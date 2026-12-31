import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse, NewReservationResponse } from "../../types/types.ts"
import { 
    customerInfoRowSchema, 
    futureAppointmentDbRowSchema, 
    getPackageDbRowSchema, 
    newReservationDbRow, 
    postReservationSchema
} from "../../../zod-schema/reservationsZodSchema.ts"
import { appointmentDuringOpenHours, appointmentEndsBeforeClose, checkDailyBookingLimit, checkAppointmentCapacity, getExistingReservations } from "../../utilities/availabilityCalculations.ts"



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


    //time must be between 9 and 18:00   but 17:00 for 2hr packages  and 14:00 for 5hr packages
    const appointmentDuringOpenHoursResult = appointmentDuringOpenHours(appointmentTime)
    if (!appointmentDuringOpenHoursResult.valid) {
        res.status(400).json({message: appointmentDuringOpenHoursResult.message})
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


        const { price, duration_minutes, max_daily_bookings } = selectedPackage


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


        //Insert the pending payment.------------------------------------------

        await client.query('COMMIT')

        res.status(201).json({message: 'Reservation was made successfully', reservationId: newReservationRow.id, checkoutUrl: 'https://wrongurl.com'})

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