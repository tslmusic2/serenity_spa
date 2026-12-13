import type { PackageDbRow, PackageDbRowArray } from "../../Zod Schema/zodSchema.ts"
import type { ZodError } from 'zod'

import 'express-session'
declare module 'express-session' {
    interface SessionData {
        userId?: number
        role?: 'customer' | 'staff' | 'admin'
        }
}




export type ObjectValidation = 
{valid: true, data: object}
| {valid: boolean, message: string}



export type GetPackageResponse = {
    packages: PackageDbRow
}

export type GetPackagesResponse = {
    packages: PackageDbRowArray
}


export type MessageResponse = {
    message: string
}

export type IssuesErrorResponse = {
    message: string
    issues: ZodError['issues']
}