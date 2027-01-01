import type { AdminPackageRow, PackageRow } from "../../zod-schema/packagesZodSchema.ts"
import type { AdminReservationRow, NewReservationRow } from "../../zod-schema/reservationsZodSchema.ts"
import type { ZodError } from 'zod'

import 'express-session'
declare module 'express-session' {
    interface SessionData {
        userId?: number
        role?: 'customer' | 'staff' | 'admin'
        }
}


//==========Email Service Types========
export type SendEmailOptions = {
    to: string
    subject: string
    text: string
    replyTo?: string
}


//=========Database Types==========
export type AvailabilityDb = {
    query(
        sql: string,
        values: (string | number | null)[]
    ): Promise<{ rows: unknown[] }>
}


//======Response Types===============
export type GetPackageResponse = {
    package: PackageRow
}

export type GetPackagesResponse = {
    packages: PackageRow[]
}

export type GetAdminPackagesResponse = {
    packages: AdminPackageRow[]
}


export type MessageResponse = {
    message: string
}

export type IssuesErrorResponse = {
    message: string
    issues: ZodError['issues']
}

export type UpdatePackagesResponse = {
    message: string
    package: AdminPackageRow
}

/*   now payment confirmed response??
export type NewReservationResponse = {
    message: string
    reservation: NewReservationRow
}*/

export type NewReservationResponse = {
    message: string
    reservationId: number
    checkoutUrl: string
}

export type UpdateReservationResponse = {
    message: string
    reservation: AdminReservationRow
}

export type AvailabilityValidationResponse = 
{
    valid: true
} |
{
    valid: false
    message: string
}


export type GetAdminReservationsResponse = {
    reservations: AdminReservationRow[]
}
export type GetAdminReservationResponse = {
    reservation: AdminReservationRow
}


//======================================
export type AppointmentTimeNumbers = [
    hours: number, min: number
]

export type ReservationAvailabilityResponse = {
    packageId: number,
    date: string,
    availableTimes: string[]
}



