import type { Request, Response } from "express";
import { reqParamIdSchema } from "../../../zod-schema/commonZodSchemas.ts"
import { adminReservationRowSchema } from "../../../zod-schema/reservationsZodSchema.ts"
import { pool } from "../../data/database.ts"
import type { GetAdminReservationResponse, IssuesErrorResponse, MessageResponse } from "../../types/types.ts";



export async function getReservationById(
    req: Request, 
    res: Response<GetAdminReservationResponse  | IssuesErrorResponse | MessageResponse>
): Promise<void> {

    const reqParamResult = reqParamIdSchema.safeParse(req.params.id)

    if (!reqParamResult.success) {
        res.status(400).json({
            message: 'Invalid id parameter', 
            issues: reqParamResult.error.issues
        })
        return
    }


    const id = reqParamResult.data

    const reservationRows = await pool.query(`
        SELECT 
            R.id,
            to_char(R.appointment_date, 'YYYY-MM-DD') AS appointment_date,
            to_char(R.appointment_date + R.appointment_time, 'HH24:MI') AS appointment_time,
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
    `, [id])

    if (reservationRows.rowCount === 0) {
        res.status(404).json({message: 'Reservation not Found'})
        return
    }
    const adminReservationRow = adminReservationRowSchema.parse(reservationRows.rows[0])

    res.status(200).json({reservation: adminReservationRow})
    return 

}