import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse, NewReservationResponse } from "../../types/types.ts"
import { customerInfoRowSchema, getPackageDbRowSchema, getPackagesDbRowsSchema, newReservationDbRow, postReservationSchema} from "../../../Zod Schema/zodSchema.ts"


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
    if(hours < 9 || hours > 18) {
        res.status(400).json({message: 'appointmentTime must be between 9:00(9am) and 18:00(6pm)'})
        return
    }
    if (min !== 0) {
        res.status(400).json({message: 'appointmentTime mimutes must be on the hour(:00)'})
        return
    }


//-----------------APPOINTMENT TRY/CATCH and CREATION---------------------------
    const client = await pool.connect()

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
            AND is_active = $2
            FOR SHARE;
            `, [packageId, 'true'])

        if(result.rowCount === 0) {
            await client.query('ROLLBACK')
            res.status(400).json({message: 'package doesnt exist or is inactive'})
            return
        }

        const selectedPackage = getPackagesDbRowsSchema.parse(result.rows)

        
        const packageInfo = selectedPackage.find(pkg => pkg.id = packageId)
        
        if (packageInfo === undefined) {
            res.status(400).json({message: 'missing package data'})
            return
        }

        const { id, price, duration_minutes, max_daily_bookings } = packageInfo


        //checks appointment will end before close
        if (hours * 60 + duration_minutes > 19 * 60) {
            await client.query('ROLLBACK')
            res.status(400).json({message: 'appointment would finish after close.  appointment must finish by 19:00'})
            return
        }

        //checks date is in the future
        const futureResult = await client.query(`
            SELECT 
            ($1::date + $2::time) >
            (clock_timestamp()AT TIME ZONE 'America/Costa_Rica') AS is_future;
            `, [appointmentDate, appointmentTime])
    
        if (!futureResult.rows[0].is_future) {
            await client.query('ROLLBACK')
            res.status(400).json({message: 'Appointments can only be booked for future timeframes in Costa Rica time'})
            return
        }

        
        //counting this package’s non-cancelled reservations on the requested date and comparing that count with max_daily_bookings
        const reservationCount = await client.query(`
                SELECT id FROM reservations
                    WHERE appointment_date = $1
                    AND package_id = $2
                    AND status != ($3)
            `, [appointmentDate, id, 'cancelled'])



        if (max_daily_bookings !== null && 
            reservationCount.rowCount !== null &&
            reservationCount.rowCount >= max_daily_bookings
        ) {
            await client.query('ROLLBACK')
            res.status(400).json({message: 'There are no more appointments available on the requested date for your requested package'})   
            return  
        }

         //Check overlapping appointments
        const appointmentCount = await client.query(`
                SELECT id, appointment_time, booking_duration_minutes FROM reservations
                    WHERE appointment_date = $1
                    AND status != ($2)
            `, [appointmentDate, 'cancelled'])

        const existingReservations = appointmentCount.rows

        const reservationTimes = []
        for (const reservation of existingReservations) {
            const [hours,minutes] = reservation.appointment_time.split(':').map(Number)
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

            if(activeCount >= 4) {
                await client.query('ROLLBACK')
                res.status(400).json({message: 'There are no more appointments available for this time frame'})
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

        const customerId = customerInfoRowSchema.parse(customerInfo)   

        
        const reservationValues = [
            customerId.id, 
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
                    customer_id, 
                    appointment_date, 
                    appointment_time, 
                    package_id, 
                    booking_price, 
                    booking_duration_minutes;
            `, reservationValues)

        const newReservationRow = newReservationDbRow.parse(newReservation.rows[0])

        await client.query('COMMIT')

        res.status(201).json({message: 'Reservation was made successfully', reservation: newReservationRow})

    } catch (err) {
        await client.query('ROLLBACK')
        throw err
    } finally {
        client.release()
    }


}