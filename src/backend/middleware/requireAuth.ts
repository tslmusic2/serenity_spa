import type { Request, Response, NextFunction } from "express"
import { pool } from "../data/database.ts"
import { authenticatedUserSchema, type AuthLocals } from "../../zod-schema/authZodSchema.ts"
import type { MessageResponse } from "../types/types.ts"

export async function requireAuth(
    req:Request, 
    res: Response<MessageResponse, AuthLocals>, 
    next:NextFunction):Promise<void> {

    if (req.session.userId === undefined) {
        res.status(401).json({message: 'Please Login'})
        return
    }


    const result = await pool.query(`
        SELECT id, role FROM users
        WHERE id = $1
    `, [req.session.userId])

    const user = result.rows[0]

    if (!user) {
        res.status(401).json({ message: 'Please Login' })
        return
    }

    const authenticatedUser = authenticatedUserSchema.parse(user)

    res.locals.user = authenticatedUser

    next()
}