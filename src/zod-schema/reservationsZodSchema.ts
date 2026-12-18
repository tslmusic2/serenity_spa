import * as z from 'zod'
import { packageDbRowSchema } from './packagesZodSchema.ts'



//==================Reservations Schema =========================

export const futureAppointmentDbRowSchema = z.object({
    is_future: z.boolean()
})

export type FutureAppointmentDbRow = z.infer<typeof futureAppointmentDbRowSchema>

export const reservationCountDbRowSchema = z.object({
    reservation_count: z.int32().nonnegative()
})

export type ReservationCountDbRow = z.infer<typeof reservationCountDbRowSchema>

//-------POST Resrvation-------------------

export const postReservationSchema = z.strictObject({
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
        .regex(/^\+?\d{7,15}$/, 'Invalid phone number'),
    appointmentDate: z.iso.date(),
    appointmentTime: z.iso.time({
        precision: -1,
        message: "Time must be in HH:MM 24-hour format"
     }),
    packageId: z.int32().positive(),
})

export type PostReservation = z.infer<typeof postReservationSchema>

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

export type CustomerInfoRow = z.infer<typeof customerInfoRowSchema>


export const newReservationDbRow = z.object({
    id: z.int32().positive(),
    customer_id: z.int32().positive(),
    appointment_date: z.iso.date(), 
    appointment_time: z.iso.time({
        precision: 0,
        message: 'Time must be in HH:MM:SS 24-hour format'
    }),
    package_id: z.int32().positive(),
    booking_price: z.string()
                    .trim()
                    .min(1)
                    .pipe(z.coerce.number<string>().nonnegative()), 
    booking_duration_minutes: z.int32().positive(),
})

export type NewReservationRow = z.infer<typeof newReservationDbRow>

export const reservationTimeDbRowsSchema = z.array(
    newReservationDbRow.pick({
        appointment_time: true,
        booking_duration_minutes: true
    })
)

export type ReservationTimeDbRows = z.infer<typeof reservationTimeDbRowsSchema>


//--------- GET availability Schema ------------

export const getReservationReqParams = z.strictObject({
    packageId: z.int32().positive(),
    date: z.iso.date()
})

export const packageAvailabilityDbRowSchema = newReservationDbRow.pick({
    appointment_date: true,
    appointment_time: true,
    booking_duration_minutes: true,
    })
    .extend({
        max_daily_bookings: true
    })

export type PackageAvailability = z.infer<typeof packageAvailabilityDbRowSchema>

export const getPackageAvailabilityDbRowSchema = z.array(packageAvailabilityDbRowSchema)

export type getPackageAvailabilityDbRow = z.infer<typeof getPackageAvailabilityDbRowSchema>