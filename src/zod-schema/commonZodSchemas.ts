import * as z from 'zod'


export const reqParamIdSchema = z.string()
    .regex(/^\d+$/, 'ID must contain only digits')
    .transform(value => Number(value))
    .pipe(z.int32().positive())

export type ReqParamId = z.infer<typeof reqParamIdSchema>