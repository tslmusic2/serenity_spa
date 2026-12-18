import type { Request, Response } from "express";
import { CLOSING_HOUR, MAX_SIMULTANEOUS_APPOINTMENTS, OPENING_HOUR } from "../../config/businessConfig.ts";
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

    /*if (#of reservations >= maxDailyBookings) {
        return 'No Available Appointments Today'
    }*/


    for (let i = OPENING_HOUR; i < CLOSING_HOUR; i++) {

        
    }



   /* return {
            "date": "2026-12-20",
            "packageId": 3,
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