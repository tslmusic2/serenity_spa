import { z } from 'zod'

const emailConfigSchema = z.object({
    SMTP_HOST: z.string().trim().nonempty(),

    SMTP_PORT: z.string()
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.int().positive().max(65535)),

    SMTP_SECURE: z.enum(['true', 'false'])
        .transform(value => value === 'true'),

    SMTP_USER: z.string().nonempty(),

    SMTP_PASS: z.string().nonempty(),

    EMAIL_FROM: z.email(),

    CONTACT_EMAIL: z.email()
})

export const emailConfig = emailConfigSchema.parse(process.env)