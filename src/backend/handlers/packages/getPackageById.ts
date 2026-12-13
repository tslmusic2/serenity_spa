import { packageDbRowSchema, reqPackageIdSchema } from "../../../Zod Schema/zodSchema.ts"
import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'


export async function getPackageById(req: Request, res: Response): Promise<void> {

    const id = reqPackageIdSchema.safeParse(req.params.id)

    if (!id.success) {
        console.error(
            'id validation failed',
            id.error.issues)
        res.status(500).json({message: 'Internal Server Error'})
        return
    }

    const values = [id, true]

    const result = await pool.query(`
        SELECT id, package_name, duration_minutes, description, price
        FROM packages
        WHERE id = $1
        AND is_active = $2;
        `, values)

    const parsedResult = packageDbRowSchema.safeParse(result.rows)
    
    if (!parsedResult.success) {
        console.error(
            'getPackage: Database validation failed',
            parsedResult.error.issues)
        res.status(500).json({message: 'Internal Server Error'})
        return
    }

    res.status(200).json({package: result.rows[0]})
}