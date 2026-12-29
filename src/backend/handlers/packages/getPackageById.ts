import { packageDbRowSchema} from "../../../zod-schema/packagesZodSchema.ts"
import { reqParamIdSchema } from "../../../zod-schema/commonZodSchemas.ts"
import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'
import type { GetPackageResponse, MessageResponse } from "../../types/types.ts"


export async function getPackageById(
    req: Request<{ id: string }>, 
    res: Response<GetPackageResponse | MessageResponse>
): Promise<void> {

    const parsedId = reqParamIdSchema.safeParse(req.params.id)

    if (!parsedId.success) {
        res.status(400).json({message: 'Invalid package ID'})
        return
    }


    const result = await pool.query(`
        SELECT 
            id, 
            package_name, 
            duration_minutes, 
            description, 
            price,
            image_filename
        FROM packages
        WHERE id = $1
        AND is_active = TRUE;
        `, [parsedId.data])

    if (result.rowCount === 0) {
        res.status(404).json({ message: 'Package not found' })
        return
    }

    const parsedResult = packageDbRowSchema.safeParse(result.rows[0])
    
    if (!parsedResult.success) {
        console.error(
            `getPackageById: Database validation failed for package ${parsedId.data}`,
            parsedResult.error.issues)
        res.status(500).json({message: 'Internal Server Error'})
        return
    }

    res.status(200).json({package: parsedResult.data})
}