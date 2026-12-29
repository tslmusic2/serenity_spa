import { adminPackageDbRowSchema, updatePackageSchema } from "../../../zod-schema/packagesZodSchema.ts"
import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { IssuesErrorResponse, MessageResponse, UpdatePackagesResponse } from "../../types/types.ts"
import { reqParamIdSchema } from "../../../zod-schema/commonZodSchemas.ts"

export async function updatePackage(
    req: Request<{ id: string }>, 
    res: Response<UpdatePackagesResponse | IssuesErrorResponse | MessageResponse>
): Promise<void> {

   //package_name, duration_minutes, description, price, max_daily_bookings, is_active
    const parsedUpdatePackage = updatePackageSchema.safeParse(req.body)

    if (!parsedUpdatePackage.success) {
        res.status(400).json({
            message: 'Invalid package data',
            issues: parsedUpdatePackage.error.issues
        })
        return
    }


    const parsedId = reqParamIdSchema.safeParse(req.params.id)

    if (!parsedId.success) {
        res.status(400).json({
            message: 'Invalid package ID'
        })
        return
    }

    const id = parsedId.data


    const updatePackageKeys = Object.keys(parsedUpdatePackage.data)


    const setFields = updatePackageKeys.map((field, index) => 
        `${field} = $${index + 1}`
    )

    const idPlaceholder = `$${setFields.length + 1}`

    const values = Object.values(parsedUpdatePackage.data)
    values.push(id)

    const result = await pool.query(`
        UPDATE packages
        SET ${setFields.join(', ')}
        WHERE id = ${idPlaceholder}  
        RETURNING id,
            package_name,
            duration_minutes,
            description,
            price,
            max_daily_bookings,
            is_active,
            image_filename;
        `, values)

    if (result.rowCount === 0) {
        res.status(404).json({
            message: 'Package not found'
        })
        return
    }

    const parsedUpdateResult = adminPackageDbRowSchema.safeParse(result.rows[0])

    if (!parsedUpdateResult.success) {
        console.error(
            `updatePackage: Database validation failed for package ${id}`,
            parsedUpdateResult.error.issues
        )
        res.status(500).json({message: 'Internal Server Error'})
        return
    }


    res.status(200).json({message: 'Package successfully updated', package: parsedUpdateResult.data})
    return

}
