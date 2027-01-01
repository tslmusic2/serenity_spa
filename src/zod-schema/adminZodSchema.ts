import z from 'zod'
import { userRegisterSchema } from './authZodSchema.ts'



export const updateCustomerSchema = z.object({
    fullName: z.string()
        .trim()
        .nonempty()
        .max(100),
    email: z.string()
        .trim()
        .toLowerCase()
        .max(100)
        .pipe(z.email()),
    phone: z.string()
        .trim()
        .regex(/^\+?\d{7,15}$/, 'Invalid phone number')
}).partial()

export type UpdateCustomer = z.infer<typeof updateCustomerSchema>


export const updateUserSchema = userRegisterSchema.pick({
    email: true,
    role: true
})

export type UpdateUser = z.infer<typeof updateUserSchema>