import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import { getDbPackagesSchema } from "../../../zod-schema/packagesZodSchema.ts"
import type { GetPackagesResponse, MessageResponse } from "../../types/types.ts"


export async function getPackages(
    _req: Request, 
    res: Response<GetPackagesResponse | MessageResponse>
): Promise<void> {

    const result = await pool.query(`
        SELECT 
            id, 
            package_name, 
            duration_minutes, 
            description, 
            price, 
            image_filename
        FROM packages
        WHERE is_active = TRUE
        ORDER BY price, id;
    `)

    const parsedResult = getDbPackagesSchema.safeParse(result.rows)

    if (!parsedResult.success) {
        console.error(
            'getPackages: Database validation failed',
            parsedResult.error.issues)
        res.status(500).json({message: 'Internal Server Error'})
        return
    }

    res.status(200).json({packages: parsedResult.data})
    
}