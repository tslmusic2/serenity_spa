import type { Request, Response } from "express";
import { LATEST_START_HOUR, OPENING_HOUR } from "../../config/businessConfig.ts";
import { pool } from "../../data/database.ts";
import { businessDateTimeDbRowSchema, getPackageDbRowSchema, getReservationReqParams} from "../../../zod-schema/reservationsZodSchema.ts";
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts";
import { appointmentEndsBeforeClose, checkAppointmentCapacity, checkDailyBookingLimit, getExistingReservations} from "../../utilities/availabilityCalculations.ts";
import type { ReservationAvailabilityResponse } from "../../types/types.ts";



export async function getReservationAvailability(
    req:Request, 
    res:Response<IssuesErrorResponse | MessageResponse | ReservationAvailabilityResponse>
): Promise<void> {

///api/reservations/availability?packageId=3&date=2026-12-24

    const reqQueryParams = req.query

    const getReservationReqParamsResult = getReservationReqParams.safeParse(reqQueryParams)

    if (!getReservationReqParamsResult.success) {
        res.status(400).json({message: 'Invalid query param data', issues: getReservationReqParamsResult.error.issues})
        return
    }

    const { packageId, date } = getReservationReqParamsResult.data


    const result = await pool.query(`
        SELECT id, price, duration_minutes, max_daily_bookings FROM packages
        WHERE id = $1
        AND is_active = TRUE;
        `, [packageId])
    
    if(result.rowCount === 0) {
        res.status(404).json({message: 'package doesnt exist or is inactive'})
        return
    }

    const selectedPackage = getPackageDbRowSchema.parse(result.rows[0])


    const { duration_minutes, max_daily_bookings } = selectedPackage



    const limit = await checkDailyBookingLimit(
        date, 
        packageId,
        max_daily_bookings,
        pool
    )

    if (!limit.valid) {
        res.status(200).json({
            packageId,
            date,
            availableTimes: []})
        return
    }


    const existingReservations = await getExistingReservations(
        date, 
        pool
    )


    //- Exclude times that have already passed in Costa Rica.
    const businessDateTimeResult = await pool.query (`
        SELECT
            to_char(local_now, 'YYYY-MM-DD') AS business_date,
            to_char(local_now, 'HH24:MI') AS business_time
        FROM (
            SELECT clock_timestamp() AT TIME ZONE 'America/Costa_Rica' AS local_now
        ) AS business_clock;
    `)

    const {business_date,  business_time} = 
        businessDateTimeDbRowSchema.parse(businessDateTimeResult.rows[0])


    const availableTimes: string[] = []
    for (let i = OPENING_HOUR; i <= LATEST_START_HOUR; i++) {

        const timeString = `${String(i).padStart(2, "0")}:00`

        if (
            date < business_date ||
            (date === business_date && timeString <= business_time)
        ) {
            continue
        }


        //Check whether the appointment would finish before closing.
        const endsBeforeCloseResult = appointmentEndsBeforeClose(timeString, duration_minutes)

        if (!endsBeforeCloseResult.valid) {
            continue
        }

        //Check simultaneous appointment capacity.
        const capacity = checkAppointmentCapacity(
            existingReservations, 
            duration_minutes,
            timeString
        )

        if (!capacity.valid) {
            continue
        }

        
        availableTimes.push(timeString)

    }

    res.status(200).json({
        packageId,
        date,
        availableTimes
    })
    return 

}
