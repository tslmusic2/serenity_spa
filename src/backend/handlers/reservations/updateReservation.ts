import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'

import type {
    IssuesErrorResponse,
    MessageResponse,
    UpdateReservationResponse
} from "../../types/types.ts"

import { reqParamIdSchema } from "../../../zod-schema/commonZodSchemas.ts"

import {
    updateReservationDbRowSchema,
    updateReservationSchema,
    getPackageDbRowSchema,
    adminReservationRowSchema
} from "../../../zod-schema/reservationsZodSchema.ts"

import {
    appointmentDuringOpenHours,
    appointmentEndsBeforeClose,
    checkAppointmentCapacity,
    checkDailyBookingLimit,
    getExistingReservations,
    isDateInFuture
} from "../../utilities/availabilityCalculations.ts"


export async function updateReservation(
    req: Request<{ id: string }>,
    res: Response<
        MessageResponse |
        IssuesErrorResponse |
        UpdateReservationResponse
    >
): Promise<void> {

    // 1. Validate reservation ID

    const parsedId = reqParamIdSchema.safeParse(req.params.id)

    if (!parsedId.success) {
        res.status(400).json({
            message: 'Invalid reservation ID',
            issues: parsedId.error.issues
        })
        return
    }

    const reservationId = parsedId.data


    // 2. Validate request body

    const parsedUpdate = updateReservationSchema.safeParse(req.body)

    if (!parsedUpdate.success) {
        res.status(400).json({
            message: 'Invalid reservation update data',
            issues: parsedUpdate.error.issues
        })
        return
    }

    const {
        appointmentDate,
        appointmentTime,
        packageId,
        status
    } = parsedUpdate.data


    // 3. Establish database connection
    const client = await pool.connect()
    let destroyClient = false
    let transactionOpen = false


    // Utility specific to this handler
    async function rejectUpdate(
        statusCode: number,
        message: string
    ): Promise<void> {

        await client.query('ROLLBACK')
        transactionOpen = false

        res.status(statusCode).json({ message })
    }

//======================================================================
    try {

        transactionOpen = true
        await client.query('BEGIN')


        // 4. Retrieve and lock the existing reservation
        const result = await client.query(`
            SELECT
                to_char(
                    appointment_date,
                    'YYYY-MM-DD'
                ) AS appointment_date,
                to_char(
                    appointment_date + appointment_time,
                    'HH24:MI'
                ) AS appointment_time,
                package_id,
                status,
                booking_price,
                booking_duration_minutes
            FROM reservations
            WHERE id = $1
            FOR UPDATE;
        `, [reservationId])

        if (result.rowCount === 0) {
            return await rejectUpdate(404, 'Reservation not found')
        }

        const currentReservation =
            updateReservationDbRowSchema.parse(result.rows[0])


        // 5. Reject updates to finalized reservations
        if (
            currentReservation.status === 'cancelled' ||
            currentReservation.status === 'completed'
        ) {
            return await rejectUpdate(
                409,
                'Completed or cancelled reservations cannot be modified'
            )
        }


        // 6. Combine existing values with requested updates
        const updateDate =
            appointmentDate ?? currentReservation.appointment_date

        const updateTime =
            appointmentTime ?? currentReservation.appointment_time

        const updatePackageId =
            packageId ?? currentReservation.package_id

        const updateStatus =
            status ?? currentReservation.status


        let bookingPrice = currentReservation.booking_price

        let bookingDurationMinutes =
            currentReservation.booking_duration_minutes


        // 7. Determine what actually changed
        const packageChanged =
            updatePackageId !== currentReservation.package_id

        const scheduleChanged =
            updateDate !== currentReservation.appointment_date ||
            updateTime !== currentReservation.appointment_time ||
            packageChanged

        const statusChanged =
            updateStatus !== currentReservation.status


        // 8. Validate status transitions

        if (statusChanged) {

            const validTransition =
                (
                    currentReservation.status === 'pending' &&
                    (
                        updateStatus === 'confirmed' ||
                        updateStatus === 'cancelled'
                    )
                ) ||
                (
                    currentReservation.status === 'confirmed' &&
                    (
                        updateStatus === 'completed' ||
                        updateStatus === 'cancelled'
                    )
                )

            if (!validTransition) {
                return await rejectUpdate(
                    409,
                    'Invalid reservation status transition'
                )
            }
        }


        // Prevent rescheduling and finalizing in the same request

        if (scheduleChanged &&
            (updateStatus === 'cancelled' || updateStatus === 'completed')
        ) {
            return await rejectUpdate(
                409,
                'Cannot reschedule and finalize a reservation together'
            )
        }


        // 9. Lock both the original and requested dates

        const datesToLock = [...new Set([
            currentReservation.appointment_date,
            updateDate
        ])].sort()

        for (const date of datesToLock) {

            await client.query(`
                SELECT pg_advisory_xact_lock(
                    1,
                    $1::date - DATE '2000-01-01'
                );
            `, [date])
        }


        // 10. Revalidate availability only if scheduling changed

        if (scheduleChanged) {

            // Retrieve the package and lock it against updates

            const packageResult = await client.query(`
                SELECT
                    id,
                    price,
                    duration_minutes,
                    max_daily_bookings
                FROM packages
                WHERE id = $1
                AND ($2::boolean = FALSE OR is_active = TRUE)
                FOR SHARE;
            `, [updatePackageId, packageChanged])

            if (packageResult.rowCount === 0) {
                return await rejectUpdate(
                    404,
                    'Package not found or is inactive'
                )
            }

            const selectedPackage =
                getPackageDbRowSchema.parse(packageResult.rows[0])


            // Only replace historical price and duration
            // if the customer is switching packages

            if (packageChanged) {
                bookingPrice = selectedPackage.price
                bookingDurationMinutes = selectedPackage.duration_minutes
            }


            // Validate operating hours

            const duringOpenHours =
                appointmentDuringOpenHours(updateTime)

            if (!duringOpenHours.valid) {
                return await rejectUpdate(
                    400,
                    duringOpenHours.message
                )
            }


            // Validate closing time

            const endsBeforeClose = appointmentEndsBeforeClose(
                updateTime,
                bookingDurationMinutes
            )

            if (!endsBeforeClose.valid) {
                return await rejectUpdate(
                    400,
                    endsBeforeClose.message
                )
            }


            // Validate future appointment

            const inFuture = await isDateInFuture(
                client,
                updateDate,
                updateTime
            )

            if (!inFuture.valid) {
                return await rejectUpdate(
                    400,
                    inFuture.message
                )
            }


            // Validate daily package booking limit

            const dailyLimit = await checkDailyBookingLimit(
                updateDate,
                updatePackageId,
                selectedPackage.max_daily_bookings,
                client,
                reservationId
            )

            if (!dailyLimit.valid) {
                return await rejectUpdate(
                    409,
                    dailyLimit.message
                )
            }


            // Retrieve other reservations on requested date

            const existingReservations = await getExistingReservations(
                updateDate,
                client,
                reservationId
            )


            // Validate simultaneous appointment capacity

            const capacity = checkAppointmentCapacity(
                existingReservations,
                bookingDurationMinutes,
                updateTime
            )

            if (!capacity.valid) {
                return await rejectUpdate(
                    409,
                    capacity.message
                )
            }
        }


        // 11. Update the reservation

        const updateResult = await client.query(`
            UPDATE reservations
            SET
                appointment_date = $1,
                appointment_time = $2,
                package_id = $3,
                status = $4,
                booking_price = $5,
                booking_duration_minutes = $6
            WHERE id = $7;
        `, [
            updateDate,
            updateTime,
            updatePackageId,
            updateStatus,
            bookingPrice,
            bookingDurationMinutes,
            reservationId
        ])

        if (updateResult.rowCount !== 1) {
            throw new Error(
                'updateReservation: Reservation update failed'
            )
        }


        // 12. Retrieve the complete updated reservation

        const updatedReservation = await client.query(`
            SELECT
                R.id,
                to_char(
                    R.appointment_date,
                    'YYYY-MM-DD'
                ) AS appointment_date,
                to_char(
                    R.appointment_date + R.appointment_time,
                    'HH24:MI'
                ) AS appointment_time,
                R.package_id,
                R.booking_duration_minutes,
                R.customer_id,
                C.full_name,
                C.email,
                C.phone,
                R.status,
                R.booking_price,
                P.package_name
            FROM reservations R
            JOIN customers C ON R.customer_id = C.id
            JOIN packages P ON R.package_id = P.id
            WHERE R.id = $1;
        `, [reservationId])

        const reservation = adminReservationRowSchema.parse(
            updatedReservation.rows[0]
        )


        // 13. Commit and return validated data
        await client.query('COMMIT')
        transactionOpen = false

        res.status(200).json({
            message: 'Reservation was updated successfully',
            reservation
        })


    } catch (err) {

        if (transactionOpen) {
            try {
                await client.query('ROLLBACK')
            } catch (rollbackError) {
                destroyClient = true
                console.error(
                    'updateReservation: Rollback failed',
                    rollbackError
                )
            }
        }

        throw err

    } finally {
        client.release(destroyClient)
    }
}