import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse, NewReservationResponse } from "../../types/types.ts"
import { 
    checkoutPackageDbRowSchema,
    customerInfoRowSchema, 
    futureAppointmentDbRowSchema,
    newReservationDbRow, 
    postReservationSchema
} from "../../../zod-schema/reservationsZodSchema.ts"
import { appointmentDuringOpenHours, appointmentEndsBeforeClose, checkDailyBookingLimit, checkAppointmentCapacity, getExistingReservations } from "../../utilities/availabilityCalculations.ts"
import {
    createCheckoutSession,
    type CreateCheckoutSessionResult
} from "../../services/payments/createCheckoutSession.ts"
import {
    retrieveCheckoutSession,
    type RetrieveCheckoutSessionResult
} from "../../services/payments/retrieveCheckoutSession.ts"
import { checkoutRequestIdSchema, existingCheckoutPaymentDbRowSchema, pendingPaymentDbRowSchema, type PendingPaymentDbRow } from "../../../zod-schema/paymentZodSchema.ts"
import { createHash } from "node:crypto"



//*****See businessConfig.ts for BOLD const variables if needed to update ******/


export async function postNewReservation(
    req: Request, 
    res: Response<NewReservationResponse | MessageResponse | IssuesErrorResponse>
): Promise<void> {

    
    const parsedPostReservation = postReservationSchema.safeParse(req.body)

    if (!parsedPostReservation.success) {
        res.status(400).json({
            message: 'Invalid reservation data', 
            issues: parsedPostReservation.error.issues
        })
        return
    }


    const {
        fullName,
        email,
        phone,
        appointmentDate,
        appointmentTime,
        packageId
    } = parsedPostReservation.data

    const checkoutRequestHash = createHash('sha256')
        .update(JSON.stringify([
            fullName,
            email,
            phone,
            appointmentDate,
            appointmentTime,
            packageId
        ]))
        .digest('hex')

    //time must be between 9 and 18:00   but 17:00 for 2hr packages  and 14:00 for 5hr packages
    const appointmentDuringOpenHoursResult = appointmentDuringOpenHours(appointmentTime)
    if (!appointmentDuringOpenHoursResult.valid) {
        res.status(400).json({message: appointmentDuringOpenHoursResult.message})
        return
    }



    const parsedRequestId = checkoutRequestIdSchema.safeParse(
        req.get('Idempotency-Key')
    )

    if (!parsedRequestId.success) {
        res.status(400).json({
            message: 'Invalid or missing idempotency key'
        })
        return
    }

    const checkoutRequestId = parsedRequestId.data.toLowerCase()


//-----------------APPOINTMENT TRY/CATCH and CREATION---------------------------
    const client = await pool.connect()
    let destroyClient = false

    let checkoutData: {
        payment: PendingPaymentDbRow
        packageName: string
        existingSessionId: string | null
    } | undefined

    try {

        await client.query('BEGIN')


        await client.query(`
            SELECT pg_advisory_xact_lock(
                2,
                hashtext($1::text)
            );
        `, [checkoutRequestId])


        const existingPaymentResult = await client.query(`
            SELECT
                id,
                reservation_id,
                amount_cents,
                currency,
                status,
                checkout_expires_at,
                checkout_request_id,
                checkout_request_hash,
                checkout_package_name,
                checkout_email,
                stripe_checkout_session_id
            FROM payments
            WHERE checkout_request_id = $1
            FOR UPDATE;
        `, [checkoutRequestId])


        if (existingPaymentResult.rowCount === 1) {

            const existingPayment = existingCheckoutPaymentDbRowSchema.parse(
                existingPaymentResult.rows[0]
            )

            if (existingPayment.checkout_request_hash !== checkoutRequestHash) {
                await client.query('ROLLBACK')

                res.status(409).json({
                    message: 'Idempotency key was already used with different reservation data'
                })
                return
            }

            if (existingPayment.status !== 'pending') {
                await client.query('ROLLBACK')

                res.status(409).json({
                    message: 'This booking attempt is no longer awaiting payment'
                })
                return
            }

            checkoutData = {
                payment: pendingPaymentDbRowSchema.parse(existingPayment),
                packageName: existingPayment.checkout_package_name,
                existingSessionId: existingPayment.stripe_checkout_session_id
            }

        } else {


            await client.query(`
                SELECT pg_advisory_xact_lock(
                    1,
                    $1::date - DATE '2000-01-01'
                );
                `, [parsedPostReservation.data.appointmentDate])

            
            const result = await client.query(`
                SELECT 
                    id, 
                    package_name,
                    price, 
                    duration_minutes, 
                    max_daily_bookings 
                FROM packages
                WHERE id = $1
                AND is_active = TRUE
                FOR SHARE;
                `, [packageId])

            if(result.rowCount === 0) {
                await client.query('ROLLBACK')
                res.status(404).json({message: 'package doesnt exist or is inactive'})
                return
            }

            const selectedPackage = checkoutPackageDbRowSchema.parse(result.rows[0])


            const { 
                package_name,
                price, 
                duration_minutes, 
                max_daily_bookings 
            } = selectedPackage


            //checks appointment will end before close
            const endsBeforeCloseResult = appointmentEndsBeforeClose(appointmentTime, duration_minutes)
            if (!endsBeforeCloseResult.valid) {
                await client.query('ROLLBACK')
                res.status(400).json({message: endsBeforeCloseResult.message})
                return
            }

            //checks date is in the future
            const futureResult = await client.query(`
                SELECT 
                ($1::date + $2::time) >
                (clock_timestamp()AT TIME ZONE 'America/Costa_Rica') AS is_future;
                `, [appointmentDate, appointmentTime])

            const { is_future } = futureAppointmentDbRowSchema.parse(
                futureResult.rows[0]
            )
        
            if (!is_future) {
                await client.query('ROLLBACK')
                res.status(400).json({message: 'Appointments can only be booked for future timeframes in Costa Rica time'})
                return
            }

            
            //counting this package’s non-cancelled reservations on the requested date and comparing that count with max_daily_bookings
            const checkDailyBookingLimitResult =  await checkDailyBookingLimit(
                appointmentDate, 
                packageId,
                max_daily_bookings,
                client
            )

            if (!checkDailyBookingLimitResult.valid) {
                await client.query('ROLLBACK')
                res.status(409).json({message: checkDailyBookingLimitResult.message})   
                return  
            }



            //Check overlapping appointments
            const existingReservations = await getExistingReservations(appointmentDate, client)


            const checkAppointmentCapacityResults = checkAppointmentCapacity(
                existingReservations, 
                duration_minutes,
                appointmentTime
            )

                if (!checkAppointmentCapacityResults.valid) {
                    await client.query('ROLLBACK')
                    res.status(409).json({message: checkAppointmentCapacityResults.message})
                    return
                }
            


            const customerResult = await client.query(`
                INSERT INTO customers (
                    full_name, email, phone
                ) VALUES (
                    $1, $2, $3
                )
                ON CONFLICT (email) DO NOTHING
                RETURNING id;
            `, [fullName, email, phone])


            let customerInfo = customerResult.rows[0]

            if (!customerInfo) {
                const existingCustomerResult = await client.query(`
                    SELECT id
                    FROM customers
                    WHERE email = $1;
                `, [email])

                customerInfo = existingCustomerResult.rows[0]
            }

            const { id: customerId } = customerInfoRowSchema.parse(customerInfo)   

            
            const reservationValues = [
                customerId, 
                appointmentDate, 
                appointmentTime,
                packageId,
                price,
                duration_minutes
            ]

            //save reservation
            const newReservation = await client.query(`
                INSERT INTO reservations (
                    customer_id, 
                    appointment_date, 
                    appointment_time, 
                    package_id, 
                    booking_price, 
                    booking_duration_minutes,
                    status
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, 'pending'
                )
                    RETURNING 
                        id,
                        customer_id, 
                        to_char(appointment_date, 'YYYY-MM-DD') AS appointment_date, 
                        appointment_time, 
                        package_id, 
                        booking_price, 
                        booking_duration_minutes;
                `, reservationValues)

            const newReservationRow = newReservationDbRow.parse(newReservation.rows[0])


            //Insert the pending payment.------------------------------------------
            const paymentResult = await client.query(`
                INSERT INTO payments (
                    reservation_id,
                    amount_cents,
                    checkout_expires_at,
                    checkout_request_id,
                    checkout_request_hash,
                    checkout_package_name,
                    checkout_email
                )
                SELECT
                    id,
                    (booking_price * 100)::integer,
                    clock_timestamp() + INTERVAL '31 minutes',
                    $2,
                    $3,
                    $4,
                    $5
                FROM reservations
                WHERE id = $1
                    AND booking_price BETWEEN 0.50 AND 999999.99
                RETURNING
                    id,
                    reservation_id,
                    amount_cents,
                    currency,
                    status,
                    checkout_expires_at,
                    checkout_request_id,
                    checkout_request_hash,
                    checkout_package_name,
                    checkout_email;
            `, [
                newReservationRow.id,
                checkoutRequestId,
                checkoutRequestHash,
                package_name,
                email
            ])

            if (paymentResult.rowCount !== 1) {
                await client.query('ROLLBACK')

                res.status(409).json({
                    message: 'This package is unavailable for online payment'
                })
                return
            }

            const pendingPayment = pendingPaymentDbRowSchema.parse(
                paymentResult.rows[0]
            )


            checkoutData = {
                payment: pendingPayment,
                packageName: pendingPayment.checkout_package_name,
                existingSessionId: null
            }

        }
        
        await client.query('COMMIT')

    } catch (err) {
        try {
            await client.query('ROLLBACK')
        } catch (rollbackError) {
            destroyClient = true
            console.error('postNewReservation: Rollback failed', rollbackError)
        }

        throw err
    } finally {
        client.release(destroyClient)
    }


    // Create Stripe Checkout Session
    if (!checkoutData) {
        throw new Error('postNewReservation: Missing checkout data')
    }

    let sessionId = checkoutData.existingSessionId

    if (sessionId === null) {

        if (checkoutData.payment.checkout_expires_at.getTime() <= Date.now()) {
            res.status(409).json({
                message: 'The checkout window has ended. Payment status must be verified.'
            })
            return
        }

        let createdCheckout: CreateCheckoutSessionResult

        try {
            createdCheckout = await createCheckoutSession({
                payment: checkoutData.payment,
                packageName: checkoutData.packageName,
                email: checkoutData.payment.checkout_email
            })

        } catch (error) {
            console.error(
                'postNewReservation: Checkout creation failed',
                error instanceof Error ? error.name : 'Unknown error'
            )

            res.status(503).json({
                message: 'Unable to initiate checkout. Please retry your booking attempt.'
            })
            return
        }

        const checkoutUpdateResult = await pool.query(`
        UPDATE payments
        SET stripe_checkout_session_id = $2,
            checkout_expires_at = $3,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
            AND status = 'pending'
            AND (
                stripe_checkout_session_id IS NULL
                OR stripe_checkout_session_id = $2
            );
    `, [
            checkoutData.payment.id,
            createdCheckout.sessionId,
            createdCheckout.expiresAt
        ])

        if (checkoutUpdateResult.rowCount !== 1) {
            throw new Error('postNewReservation: Failed to save checkout session')
        }

        sessionId = createdCheckout.sessionId
    }



    let checkoutResult: RetrieveCheckoutSessionResult

    try {
        checkoutResult = await retrieveCheckoutSession(
            sessionId,
            checkoutData.payment
        )

    } catch (error) {
        console.error(
            'postNewReservation: Checkout retrieval failed',
            error instanceof Error ? error.name : 'Unknown error'
        )

        res.status(503).json({
            message: 'Unable to retrieve checkout. Please retry your booking attempt.'
        })
        return
    }

    if (checkoutResult.status !== 'open') {
        res.status(409).json({
            message: checkoutResult.status === 'complete'
                ? 'Checkout has already been completed. Payment is being verified.'
                : 'This checkout session has expired.'
        })
        return
    }

    res.status(201).json({
        message: 'Reservation awaiting payment',
        reservationId: checkoutData.payment.reservation_id,
        checkoutUrl: checkoutResult.checkout.checkoutUrl
    })
}