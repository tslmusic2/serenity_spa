import type { Request, Response } from "express";
import { adminReservationRowsSchema, getReservationsQuerySchema} from "../../../zod-schema/reservationsZodSchema.ts";
import { pool } from "../../data/database.ts";
import type { GetAdminReservationsResponse, IssuesErrorResponse} from "../../types/types.ts";


export async function getReservations(
    req: Request, 
    res: Response<GetAdminReservationsResponse | IssuesErrorResponse>
): Promise<void> {
//  This will get all reservations.  its filtered by month, week or day and status
//   /?startDate=2026-12-01&endDate=2027-01-01&status=all

    const reqQueryResult = getReservationsQuerySchema.safeParse(req.query)

    if (!reqQueryResult.success) {
        res.status(400).json({
            message: 'Invalid query parameters', 
            issues: reqQueryResult.error.issues
        })
        return
    }


    const { startDate, endDate, status} = reqQueryResult.data

    const values = [startDate, endDate]

    let whereStatement = `WHERE R.appointment_date >= $1::date
        AND R.appointment_date < $2::date`
    
    if (status === 'active') {
        whereStatement += ` AND R.status IN ('pending', 'confirmed')`
    } else if (status !== 'all') {
        whereStatement += ` AND R.status = $3`
        values.push(status)
    }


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
        ${whereStatement}
        ORDER BY R.appointment_date, R.appointment_time, R.id;
    `, values)

    const adminReservationRows = adminReservationRowsSchema.parse(reservationRows.rows)

    res.status(200).json({reservations: adminReservationRows})
    return 

}
