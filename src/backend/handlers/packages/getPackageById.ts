import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'

FINISH
export async function getPackageById(req: Request, res: Response): Promise<void> {

    const id = Number(req.url.split('/').pop())

    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
        return sendJson(res, 400, {message: 'id must be a number between 1 and 2147483647'})
    }

    const values = [id, true]

    const result = await pool.query(`
        SELECT id, package_name, duration_minutes, description, price
        FROM packages
        WHERE id = $1
        AND is_active = $2;
        `, values)

    if (result.rowCount === 0) {
        return sendJson(res, 404, {message: 'id could not be found'})
    }

    return sendJson(res, 200, {message: 'request was successful', package: result.rows[0]})
}