import type { Request, Response, NextFunction } from 'express'
import { loginDbUserRowSchema, loginUserSchema } from '../../../Zod Schema/zodSchema.ts'
import { pool } from '../../data/database.ts'
import argon2 from 'argon2'
import type { MessageResponse } from '../../types/types.ts'

export async function loginUser(
    req: Request,
    res: Response<MessageResponse>,
    next: NextFunction
): Promise<void> {


    const parsedUser = loginUserSchema.safeParse(req.body)

    if (!parsedUser.success) {
        res.status(400).json({message: 'Invalid login data'})
        return
    }

    const { email, password } = parsedUser.data

    

    const result = await pool.query(`
        SELECT id, password_hash FROM users
        WHERE email = $1
    `, [email])

    if (result.rowCount !== 1) {
        res.status(401).json({message: 'Invalid Credentials'})
        return
    }

    const user = loginDbUserRowSchema.parse(result.rows[0])



    const isVerified = await argon2.verify(user.password_hash, password)
    
    if (!isVerified) {
        res.status(401).json({message: 'Invalid Credentials'})
        return
    }


    req.session.regenerate((err) => {
        if (err) {
            next(err)
            return
        }

        req.session.userId = user.id



        req.session.save((err) => {
            if (err) {
                next(err)
                return
            }

            res.status(200).json({ message: 'You are logged in' })
        })
    })
}