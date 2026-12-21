import type { Request, Response } from "express";
import { adminReservationRowSchema, getReservationsQuerySchema, type AdminReservationRow } from "../../../zod-schema/reservationsZodSchema.ts";
import { pool } from "../../data/database.ts";
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts";


export async function getReservations(
    req: Request, 
    res: Response<AdminReservationRow | IssuesErrorResponse>
): Promise<void> {
//  This will get all reservations.  its filtered by month, week or day
//   /?startDate=2026-12-01&endDate=2027-01-01

    const reqQueryResult = getReservationsQuerySchema.safeParse(req.query)

    if (!reqQueryResult.success) {
        res.status(400).json({
            message: 'Invalid query parameters', 
            issues: reqQueryResult.issues
        })
        return
    }


    const { startDate, endDate} = reqQueryResult.data


    const reservationRows = await pool.query(`
        SELECT 
            id,
            to_char(R.appointment_date, 'YYYY-MM-DD') AS appointment_date,
            to_char(R.appointment_time, 'HH:MM) AS appointment_time
            package_id,
            booking_duration_minutes,
            customer_id,
            full_name,
            email,
            phone,
            R.status
        FROM reservations R
        JOIN customers C ON R.customer_id = C.id
        WHERE R.appointment_date >= $1::date
        AND R.appointment_date < $2::date
        AND status NOT IN ('cancelled' | 'completed')
    `, [startDate, endDate])

    const adminReservationRows = adminReservationRowSchema.parse(reservationRows.rows)

    res.status(200).json(adminReservationRows)
    return 

}

/*  AdminReservationRow   
        id: z.int32().positive(),
        appointment_date: postReservationSchema.shape.appointmentDate,
        appointment_time: postReservationSchema.shape.appointmentTime,
        package_id: postReservationSchema.shape.packageId,
        booking_duration_min: z.int32().positive(),
        customer_id: z.int32().positive(),
        full_name: postReservationSchema.shape.fullName,
        email: postReservationSchema.shape.email,
        phone:*/