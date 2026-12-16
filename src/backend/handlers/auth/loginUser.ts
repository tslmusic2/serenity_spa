import type { Request, Response, NextFunction } from 'express'
import { loginDbUserRowSchema, loginUserSchema } from '../../../zod-schema/authZodSchema.ts'
import { pool } from '../../data/database.ts'
import argon2 from 'argon2'
import type { MessageResponse } from '../../types/types.ts'


const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=3,p=4$8JJL6azEF9iMlhTryDglgA$sP7gCtecfGuPrHY6LeL4kLB/13pC7yHCAO8HGMrC/To'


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


    const user = result.rows[0] === undefined
    ? null
    : loginDbUserRowSchema.parse(result.rows[0])

    const passwordHash = user?.password_hash ?? DUMMY_PASSWORD_HASH

    const isVerified = await argon2.verify(passwordHash, password)

    if (!user || !isVerified) {
        res.status(401).json({ message: 'Invalid credentials' })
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