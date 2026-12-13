import { postPackageSchema } from "../../../Zod Schema/zodSchema.ts"
import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts"


export async function addNewPackage(
    req: Request, 
    res: Response<MessageResponse | IssuesErrorResponse>
): Promise<void> {

   //package_name, duration_minutes, description, price, max_daily_bookings, is_active
    const parsedpostPackage = postPackageSchema.safeParse(req.body)

    if (!parsedpostPackage.success) {
        console.error(
            'postPackage validation failed',
            parsedpostPackage.error.issues)
        res.status(400).json({message: 'Invalid package data'})
        return
    }

       

    const parsedpostPackageKeys = Object.keys(parsedpostPackage.data)

    const placeholders = parsedpostPackageKeys.map((_field, index) => `$${index + 1}`).join(', ')

    const values = Object.values(parsedpostPackage.data)


    const result = await pool.query(`
        INSERT INTO packages(
            ${parsedpostPackageKeys}
        ) VALUES (
            ${placeholders}
        )
        RETURNING package_name;
        `, values)

    const packageName = result.rows[0].package_name
    
    res.status(201).json({message: `The ${packageName} package was successfully created`})
    return
}