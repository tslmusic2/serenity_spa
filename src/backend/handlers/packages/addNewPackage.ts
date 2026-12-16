import { postPackageSchema } from "../../../zod-schema/packagesZodSchema.ts"
import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts"


export async function addNewPackage(
    req: Request, 
    res: Response<MessageResponse | IssuesErrorResponse>
): Promise<void> {

   //package_name, duration_minutes, description, price, max_daily_bookings, is_active
    const parsedPostPackage = postPackageSchema.safeParse(req.body)

    if (!parsedPostPackage.success) {
        res.status(400).json({
            message: 'Invalid package data',
            issues: parsedPostPackage.error.issues
        })
        return
    }

    const {
        package_name,
        duration_minutes,
        description,
        price,
        max_daily_bookings,
        is_active
    } = parsedPostPackage.data



    const result = await pool.query(`
        INSERT INTO packages(
            package_name,
        duration_minutes,
        description,
        price,
        max_daily_bookings,
        is_active
        ) VALUES ($1, $2, $3, $4, $5, $6);
        `, [package_name,
        duration_minutes,
        description,
        price,
        max_daily_bookings ?? null,
        is_active])

    if (result.rowCount !== 1) {
        throw new Error('addNewPackage: Package creation failed')
    }

    
    res.status(201).json({message: `The ${package_name} package was successfully created`})
}