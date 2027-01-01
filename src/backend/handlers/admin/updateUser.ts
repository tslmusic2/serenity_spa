import type { Request, Response } from "express";
import { reqParamIdSchema } from "../../../zod-schema/commonZodSchemas.ts";
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts";
import { updateUserSchema } from "../../../zod-schema/adminZodSchema.ts";
import { pool } from "../../data/database.ts";


//!!!!!!!!!!!!!!!!!!!Check that this is correct!!!!!!!!!!!!!!!!!!!!!!!!!!
//==================Specifically loo into checking the email db constraint in the query========
export async function updateUser(
    req: Request, 
    res: Response<MessageResponse |
            IssuesErrorResponse>
): Promise<void> {

    const userId = reqParamIdSchema.safeParse(req.params.id)

    if (!userId.success) {
        res.status(400).json({
            message: 'Invalid or missing user id parameter',
            issues: userId.error.issues
        })
        return
    }

    const updateUserInfo = updateUserSchema.safeParse(req.body)

    if (!updateUserInfo.success) {
        res.status(400).json({
            message: 'Invalid req body content',
            issues: updateUserInfo.error.issues
        })
        return
    }


    const updateFields = Object.keys(updateUserInfo.data).map((field, index) => {
        return `${field} = $${index + 1}`
    })

    const values = Object.values(updateUserInfo.data)
    const id = `$${values.length + 1}`


//in update query we will check email unique constraint

    const result = await pool.query(`
        UPDATE uers
        SET ${updateFields.join(', ')}
        WHERE id = ${id}
        RETURNING 
            email, role
    `, [userId])

    if (result.rowCount !== 1) {
        res.status(404).json({message: 'User not found'})
        return
    }

    res.status(200).json({message: 'User updated successfully'})
}