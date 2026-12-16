import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse, NewReservationResponse } from "../../types/types.ts"
import { 
    customerInfoRowSchema, 
    futureAppointmentDbRowSchema, 
    getPackageDbRowSchema, 
    newReservationDbRow, 
    postReservationSchema, 
    reservationCountDbRowSchema, 
    reservationTimeDbRowsSchema
} from "../../../zod-schema/reservationsZodSchema.ts"
import { CLOSING_HOUR, LATEST_START_HOUR, MAX_SIMULTANEOUS_APPOINTMENTS, OPENING_HOUR } from "../../config/businessConfig.ts"



//*****See businessConfig.ts for BOLD const if needed to update ******/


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


    //time must be between 9 and 18:00   but 17:00 for 2hr packages  and 14:00 for 5hr packages
    const [hours = 0, min = 0] = appointmentTime.split(':').map(Number)
    if(hours < OPENING_HOUR || hours > LATEST_START_HOUR) {
        res.status(400).json({message: `appointmentTime must be between ${OPENING_HOUR} and ${LATEST_START_HOUR}`})
        return
    }
    if (min !== 0) {
        res.status(400).json({message: 'appointmentTime mimutes must be on the hour(:00)'})
        return
    }


//-----------------APPOINTMENT TRY/CATCH and CREATION---------------------------
    const client = await pool.connect()
    let destroyClient = false

    try {

        await client.query('BEGIN')

        await client.query(`
            SELECT pg_advisory_xact_lock(
                1,
                $1::date - DATE '2000-01-01'
            );
            `, [parsedPostReservation.data.appointmentDate])

        
        const result = await client.query(`
            SELECT id, price, duration_minutes, max_daily_bookings FROM packages
            WHERE id = $1
            AND is_active = TRUE
            FOR SHARE;
            `, [packageId])

        if(result.rowCount === 0) {
            await client.query('ROLLBACK')
            res.status(404).json({message: 'package doesnt exist or is inactive'})
            return
        }

        const selectedPackage = getPackageDbRowSchema.parse(result.rows[0])


        const { id, price, duration_minutes, max_daily_bookings } = selectedPackage


        //checks appointment will end before close
        if (hours * 60 + duration_minutes > CLOSING_HOUR * 60) {
            await client.query('ROLLBACK')
            res.status(400).json({message: `appointment would finish after close.  appointment must finish by ${CLOSING_HOUR}`})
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
        const reservationCount = await client.query(`
                SELECT COUNT(*)::int AS reservation_count
                FROM reservations
                WHERE appointment_date = $1
                AND package_id = $2
                AND status != 'cancelled';
            `, [appointmentDate, id])

        const { reservation_count } = reservationCountDbRowSchema.parse(reservationCount.rows[0])


        if (max_daily_bookings !== null && 
            reservation_count >= max_daily_bookings
        ) {
            await client.query('ROLLBACK')
            res.status(409).json({message: 'There are no more appointments available on the requested date for your requested package'})   
            return  
        }

         //Check overlapping appointments
        const appointmentCount = await client.query(`
                SELECT appointment_time, booking_duration_minutes FROM reservations
                    WHERE appointment_date = $1
                    AND status != 'cancelled'
            `, [appointmentDate])

        const existingReservations = reservationTimeDbRowsSchema.parse(
                appointmentCount.rows
            )

        const reservationTimes: {
            startTime: number
            endTime: number
        }[] = []

        for (const reservation of existingReservations) {
            const [hours = 0,minutes = 0] = reservation.appointment_time.split(':').map(Number)
            const startTime = hours * 60 + minutes
            const endTime = startTime + reservation.booking_duration_minutes

            reservationTimes.push({startTime, endTime})
        }

        const newReservationStart = hours * 60 + min
        const newReservationEnd = newReservationStart + duration_minutes

        for(let minute = newReservationStart; minute < newReservationEnd; minute++) {
            let activeCount = 0
            for (const reservation of reservationTimes) {
                if (reservation.startTime <= minute && minute < reservation.endTime)
                    activeCount += 1
            }

            if (activeCount >= MAX_SIMULTANEOUS_APPOINTMENTS) {
                await client.query('ROLLBACK')
                res.status(409).json({message: 'There are no more appointments available for this time frame'})
                return
            }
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
                booking_duration_minutes
            ) VALUES (
                $1, $2, $3, $4, $5, $6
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

        await client.query('COMMIT')

        res.status(201).json({message: 'Reservation was made successfully', reservation: newReservationRow})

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
}