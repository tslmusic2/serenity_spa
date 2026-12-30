import * as z from 'zod'




export const postContactMessageSchema = z.strictObject({
    name: z.string().trim().nonempty().max(100),
    email: z.string()
        .trim()
        .toLowerCase()
        .max(150)
        .pipe(z.email()),
    phone: z.string()
        .trim()
        .max(30)
        .regex(/^\+?[0-9 ().-]+$/, 'Invalid phone number')
        .refine(value => {
            const digits = value.replace(/\D/g, '')

            return digits.length >= 7 && digits.length <= 15
        }, 'Phone number must contain 7 to 15 digits'),
    topic: z.enum([
        'general-question',
        'treatments-services',
        'massages',
        'spa-packages',
        'existing-reservation',
        'other'
    ]),
    message: z.string().trim().nonempty().max(3000)
})

export type PostContactMessage = z.infer<typeof postContactMessageSchema>


//----------response Schema -------
export const contactResponseSchema = z.object({
    message: z.string().trim().min(1)
})

export type ContactResponse = z.infer<typeof contactResponseSchema>