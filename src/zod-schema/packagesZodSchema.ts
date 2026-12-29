import * as z from 'zod'



//====================Packages Schema ===========================

//----------GET Package --------------
export const packageDbRowSchema = z.object({
    id: z.int32().positive(), 
    package_name: z.string().nonempty(), 
    duration_minutes: z.int32().positive(), 
    description: z.string().nonempty(), 
    price: z.string()
        .trim()
        .min(1)
        .pipe(z.coerce.number<string>().nonnegative()),
    image_filename: z.string()
        .trim()
        .max(255)
        .regex(/^[a-zA-Z0-9_-]+\.(webp|png)$/, {
            message: 'Invalid image filename'
    })
})

export const getDbPackagesSchema = z.array(packageDbRowSchema)

export type PackageRow = z.infer<typeof packageDbRowSchema>


export const getPackagesResponseSchema = z.object({
    packages: z.array(
        packageDbRowSchema.extend({
            price: z.number().nonnegative()
        })
    )
})

export type GetPackagesResponse = z.infer<typeof getPackagesResponseSchema>




//----------POST Package --------------

export const postPackageSchema = z.strictObject({ 
    package_name: z.string().trim().nonempty().max(100), 
    duration_minutes: z.int32().positive().max(1440), 
    description: z.string().trim().nonempty().max(2000), 
    price: z.number()
        .nonnegative()
        .max(99999999.99)
        .multipleOf(0.01),
    max_daily_bookings: z.int32().positive().nullish(),
    is_active: z.boolean().default(true),
    image_filename: z.string()
        .trim()
        .max(255)
        .regex(/^[a-zA-Z0-9_-]+\.(webp|png)$/, {
            message: 'Invalid image filename'
    })
})

export type PostPackage = z.infer<typeof postPackageSchema>


//----------PATCH Package --------------
export const updatePackageSchema = postPackageSchema
    .partial()
    .extend({
        is_active: z.boolean().optional()
    })
    .refine(data => Object.keys(data).length > 0, {
        message: 'At least one field must be provided'
    })
    

export type UpdatePackage = z.infer<typeof updatePackageSchema>


export const adminPackageDbRowSchema = packageDbRowSchema.extend({
    max_daily_bookings: z.int32().positive().nullable(),
    is_active: z.boolean()
})

export type AdminPackageRow = z.infer<typeof adminPackageDbRowSchema>

export const getAdminDbPackagesSchema = z.array(adminPackageDbRowSchema)

//==============================================================