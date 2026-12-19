import type { Request, Response } from "express";
import { CLOSING_HOUR, LATEST_START_HOUR, MAX_SIMULTANEOUS_APPOINTMENTS, OPENING_HOUR } from "../../config/businessConfig.ts";
import { pool } from "../../data/database.ts";
import { getPackageAvailabilityDbRowSchema, getReservationReqParams} from "../../../zod-schema/reservationsZodSchema.ts";
import type { IssuesErrorResponse } from "../../types/types.ts";



export async function getReservationAvailability(
    req:Request, 
    res:Response<IssuesErrorResponse>) {

///api/reservations/availability?packageId=3&date=2026-12-20

    const reqQueryParams = req.query

    const getReservationReqParamsResult = getReservationReqParams.safeParse(reqQueryParams)

    if (!getReservationReqParamsResult.success) {
        res.status(400).json({message: 'Invalid query param data', issues: getReservationReqParamsResult.error.issues})
        return
    }

    const { packageId, date } = getReservationReqParamsResult.data


    const getReservations = await pool.query(`
        SELECT 
            appointment_date,
            appointment_time,
            booking_duration_minutes,
            max_daily_bookings
        FROM reservations R
        JOIN packages P ON P.id = R.package_id
        WHERE package_id = $1
        AND appointment_date = $2
        AND status IN('pending', 'confirmed')
    `, [packageId, date])

    const packageAvailability = getPackageAvailabilityDbRowSchema.parse(getReservations)

    

    let availableTimes = []
    for (let i = OPENING_HOUR; i < LATEST_START_HOUR; i++) {

        const appointmentTimes = packageAvailability.filter(reservation => reservation.appointment_time)


       /*if (#of packageId reservations >= maxDailyBookings) {
        return 'No Available Appointments Today'
    }*/ 



    //MAX_SIMULTANEOUS_APPOINTMENTS = 4
        //appointment_time + duration
        //see times where this is happening and then theres no more than 4 allowed
        if (appointmentTime + bookingDurationMinutes)



    }



   /* return {
            "date": "2026-12-20",   date,
            "packageId": 3,         packageId,
            "availableTimes": [
                "09:00",
                "10:00",
                "13:00",
                "14:00",
                "15:00"
            ]
        }
    */

}