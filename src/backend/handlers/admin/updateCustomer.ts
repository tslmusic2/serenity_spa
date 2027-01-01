import type { Request, Response } from "express";
import { reqParamIdSchema } from "../../../zod-schema/commonZodSchemas.ts";
import type { IssuesErrorResponse, MessageResponse } from "../../types/types.ts";
import { updateCustomerSchema } from "../../../zod-schema/adminZodSchema.ts";
import { pool } from "../../data/database.ts";


//!!!!!!!!!!!!!!!!!!!Check that this is correct!!!!!!!!!!!!!!!!!!!!!!!!!!
//==================Specifically loo into checking the email db constraint in the query========
export async function updateCustomer(
    req: Request, 
    res: Response<MessageResponse |
            IssuesErrorResponse>
): Promise<void> {

    const customerId = reqParamIdSchema.safeParse(req.params.id)

    if (!customerId.success) {
        res.status(400).json({
            message: 'Invalid or missing customer id parameter',
            issues: customerId.error.issues
        })
        return
    }

    const updateCustomerInfo = updateCustomerSchema.safeParse(req.body)

    if (!updateCustomerInfo.success) {
        res.status(400).json({
            message: 'Invalid req body content',
            issues: updateCustomerInfo.error.issues
        })
        return
    }


//full_name, email, phone

    const updateFields = Object.keys(updateCustomerInfo.data).map((field, index) => {
        return `${field} = $${index + 1}`
    })

    const values = Object.values(updateCustomerInfo.data)
    const id = `$${values.length + 1}`


//in update query we will check email unique constraint

    const result = await pool.query(`
        UPDATE customers
        SET ${updateFields.join(', ')}
        WHERE id = ${id}
        RETURNING 
            full_name, email, phone
    `, [customerId])

    if (result.rowCount !== 1) {
        res.status(404).json({message: 'Customer not found'})
        return
    }

    res.status(200).json({message: 'Customer updated successfully'})
}
