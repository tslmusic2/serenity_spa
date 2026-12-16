import argon2 from 'argon2'
import { userRegisterSchema } from '../../../zod-schema/authZodSchema.ts'
import { pool } from '../../data/database.ts'
import type { Request, Response } from "express"
import type { IssuesErrorResponse, MessageResponse } from '../../types/types.ts'



export async function registerUser(
    req:Request, 
    res:Response<MessageResponse | IssuesErrorResponse>
): Promise<void> {


    const parsedUserRegister = userRegisterSchema.safeParse(req.body)

    if (!parsedUserRegister.success) {
        res.status(400).json({
            message: 'Invalid registration data', 
            issues: parsedUserRegister.error.issues
        })
        return
    }

    const {email , password, role } = parsedUserRegister.data


    const passwordHash = await argon2.hash(password)

    const result = await pool.query(`
        INSERT INTO users (email , password_hash, role)
        VALUES ($1, $2, $3)
        ON CONFLICT (email) DO NOTHING;
    `, [email, passwordHash, role])

    if (result.rowCount === 0) {
        res.status(409).json({message: 'Email is already registered'})
        return
    }
    
    res.status(201).json({message: `Account for ${email} was created successfully`})

}