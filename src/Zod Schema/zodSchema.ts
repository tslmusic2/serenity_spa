import * as z from 'zod'



//=================Auth Schema =========================

//----------Employee Registration------
export const userRegisterSchema = z.strictObject({
    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email()),
    password: z.string()
        .min(8)
        .max(100)
        .regex(/^[\x21-\x7E]+$/, { message: 'Password contains unsupported characters' }),
    role: z.enum(['admin', 'employee'])
})

export type UserRegister = z.infer<typeof userRegisterSchema>


//------requireAuth ----------

export const authenticatedUserSchema = z.object({
    id: z.int().positive(),
    role: z.enum(['admin', 'employee'])
})

export type AuthenticatedUser = z.infer<typeof authenticatedUserSchema>

export type AuthLocals = {
    user: AuthenticatedUser
}


export const loginUserSchema = z.object({
    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email()),
    password: z.string()
        .min(8)
        .max(100)
        .regex(/^[\x21-\x7E]+$/, { message: 'Password contains unsupported characters' }), 
})

export type LoginUser = z.infer<typeof loginUserSchema>

export const loginDbUserRowSchema = z.object({
    id: z.int().positive(),
    password_hash: z.string().nonempty()
})

export type LoginDbUserRow = z.infer<typeof loginDbUserRowSchema>

//======================================================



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
        .pipe(z.coerce.number<string>().nonnegative())
})

export const getDbPackagesSchema = z.array(packageDbRowSchema)

export type PackageRow = z.infer<typeof packageDbRowSchema>


export const reqParamIdSchema = z.string()
    .regex(/^\d+$/, 'ID must contain only digits')
    .transform(value => Number(value))
    .pipe(z.int32().positive())

export type ReqParamId = z.infer<typeof reqParamIdSchema>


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
    is_active: z.boolean().default(true)
})

export type PostPackage = z.infer<typeof postPackageSchema>

export const updatePackageSchema = postPackageSchema
    .partial()
    .extend({
        is_active: z.boolean().optional()
    })
    .refine(data => Object.keys(data).length > 0, {
        message: 'At least one field must be provided'
    })


//----------PATCH Package --------------
export type UpdatePackage = z.infer<typeof updatePackageSchema>


export const adminPackageDbRowSchema = packageDbRowSchema.extend({
    max_daily_bookings: z.int32().positive().nullable(),
    is_active: z.boolean()
})

export type AdminPackageRow = z.infer<typeof adminPackageDbRowSchema>

export const getAdminDbPackagesSchema = z.array(adminPackageDbRowSchema)

//==============================================================




//==================Reservations Schema =========================

//-------POST Resrvation-------------------

export const postReservationSchema = z.object({
    fullName: z.string().trim().nonempty(),
    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email()),
    phone: z.int().positive(),
    appointmentDate: z.iso.date(),
    appointmentTime: z.iso.time({
        precision: -1,
        message: "Time must be in HH:MM 24-hour format"
     }),
    packageId: z.int32().positive(),
})

export type postReservation = z.infer<typeof postReservationSchema>

export const getPackageDbRowSchema = packageDbRowSchema
    .pick({
        id: true, 
        price: true, 
        duration_minutes: true
    })
    .extend({max_daily_bookings: 
        z.int32()
        .positive()
        .nullable(),
    })

export type GetPackageDbRow = z.infer<typeof getPackageDbRowSchema>

export const getPackagesDbRowsSchema = z.array(getPackageDbRowSchema)

export type GetPackagesDbRow = z.infer<typeof getPackagesDbRowsSchema>

export const customerInfoRowSchema = z.object({
    id: z.int32().positive()
})

export type customerInfoRow = z.infer<typeof customerInfoRowSchema>


export const newReservationDbRow = z.object({
    customer_id: z.int32().positive(),
    appointment_date: z.date(), 
    appointment_time: z.iso.time({
                message: "Time must be in HH:MM:SS 24-hour format"
                }),
    package_id: z.int32().positive(),
    booking_price: z.string()
                    .trim()
                    .min(1)
                    .pipe(z.coerce.number<string>().nonnegative()), 
    booking_duration_minutes: z.int32().positive(),
})

export type NewReservationRow = z.infer<typeof newReservationDbRow>