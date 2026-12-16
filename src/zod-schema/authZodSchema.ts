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