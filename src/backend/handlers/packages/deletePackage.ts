import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'


export async function deletePackage(req: Request, res: Response): Promise<void> {

    //----------------------------------------------------------//
    if (!ADMIN_API_KEY || req.headers['x-admin-key'] !== ADMIN_API_KEY) {
        return sendJson(res, 403, { message: 'Admin access required' })
    }
    //----------------------------------------------------------//

    const id = Number(req.url.split('/').pop())

    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
        return sendJson(res, 400, {message: 'id must be an integer between 1 to 2147483647'})
    }


    let result
    try {
        result = await pool.query(`
            DELETE FROM packages
                WHERE id = $1
            RETURNING *;
            `, [id])

    } catch (err) {
        if (err.code === '23503') {
            return sendJson(res, 409, {
                message: 'This package is referenced by a reservation and cannot be deleted. Please deaqctivate it instead'})
        }

        throw err
    }

    if (result.rowCount === 0) {
        return sendJson(res, 404, {message: 'Package could not be found'})
    }

    return sendJson(res, 200, {message: 'Package successfully deleted', package: result.rows[0]})

}