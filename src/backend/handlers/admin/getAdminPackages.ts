import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'

import { getAdminDbPackagesSchema } from "../../../zod-schema/packagesZodSchema.ts"
import type { GetAdminPackagesResponse, MessageResponse } from "../../types/types.ts"


export async function getAdminPackages(
    _req: Request, 
    res: Response<GetAdminPackagesResponse | MessageResponse>
): Promise<void> {

    const result = await pool.query(`
        SELECT id, 
            package_name, 
            duration_minutes, 
            description, 
            price,
            max_daily_bookings,
            is_active
        FROM packages
        ORDER BY price, id;
    `)

    const parsedResult = getAdminDbPackagesSchema.safeParse(result.rows)

    if (!parsedResult.success) {
        console.error(
            'getAdminPackages: Database validation failed',
            parsedResult.error.issues)
        res.status(500).json({message: 'Internal Server Error'})
        return
    }

    res.status(200).json({packages: parsedResult.data})
    
}