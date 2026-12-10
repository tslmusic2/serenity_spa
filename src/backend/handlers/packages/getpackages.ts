import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'


FINISH
export async function getPackages(req: Request, res: Response): Promise<void> {

    const result = await pool.query(`
        SELECT id, package_name, duration_minutes, description, price
        FROM packages
        WHERE is_active= TRUE
        ORDER BY price, id;
        `)

    res.json({message: 'request was successful', packages: result.rows})
}