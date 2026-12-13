import { updatePackageSchema } from "../../../Zod Schema/zodSchema.ts"
import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts"

export async function updatePackage(
    req: Request, 
    res: Response<MessageResponse | IssuesErrorResponse>
): Promise<void> {

   //package_name, duration_minutes, description, price, max_daily_bookings, is_active
    const parsedpostPackage = updatePackageSchema.safeParse(req.body)

    if (!parsedpostPackage.success) {
        console.error(
            'postPackage validation failed',
            parsedpostPackage.error.issues)
        res.status(400).json({message: 'Invalid package data'})
        return
    }




    const 

    const setFields = parsedReqArr.map((field, index) => 
        `${field} = $${index + 1}`
    )

    const idPlaceholder = `$${setFields.length + 1}`

    const values = Object.values(parsedReqBody)
    values.push(id)

    const result = await pool.query(`
        UPDATE packages
        SET ${setFields.join(', ')}
        WHERE id = ${idPlaceholder}  
        RETURNING * 
        `, values)

    if (result.rowCount === 0) {
        return sendJson(res, 404, {message: 'Package could not be found'})
    }

    return sendJson(res, 200, {message: 'Package successfully updated', package: result.rows})


}
