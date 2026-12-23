import type { PoolClient, Pool } from 'pg'
import { futureAppointmentDbRowSchema, reservationCountDbRowSchema, reservationTimeDbRowsSchema, type ReservationTimeDbRows } from "../../zod-schema/reservationsZodSchema.ts"
import { CLOSING_HOUR, LATEST_START_HOUR, MAX_SIMULTANEOUS_APPOINTMENTS, OPENING_HOUR } from "../config/businessConfig.ts"
import type { AvailabilityDb, AvailabilityValidationResponse } from "../types/types.ts"






//time must be between 9 and 18:00   but 17:00 for 2hr packages  and 14:00 for 5hr packages
export function appointmentDuringOpenHours(
    appointmentTime:string
): AvailabilityValidationResponse {

    const [hours = 0, min = 0] = appointmentTime.split(':').map(Number)
    if(hours < OPENING_HOUR || hours > LATEST_START_HOUR) {
        return {valid: false, message: `appointmentTime must be between ${OPENING_HOUR} and ${LATEST_START_HOUR}`}
      
    }
    if (min !== 0) {
        return {valid: false, message: 'appointmentTime minutes must be on the hour(:00)'}
    }

    return {valid: true}
}



    //checks appointment will end before close--------------------------------
export function appointmentEndsBeforeClose(
    appointmentTime:string,
    durationMinutes: number
): AvailabilityValidationResponse {
    const [hours = 0, min = 0] = appointmentTime.split(':').map(Number)
    if (hours * 60 + min + durationMinutes > CLOSING_HOUR * 60) {
        return {valid: false, message: `appointment would finish after close.  appointment must finish by ${CLOSING_HOUR}`}
    }

    return {valid: true}
}

//==========================================================================



//checks date is in the future
export async function isDateInFuture(
    db: Pool | PoolClient,
    appointmentDate: string,
    appointmentTime: string
): Promise<AvailabilityValidationResponse> {
    const futureResult = await db.query(`
        SELECT 
        ($1::date + $2::time) >
        (clock_timestamp()AT TIME ZONE 'America/Costa_Rica') AS is_future;
        `, [appointmentDate, appointmentTime])

    const { is_future } = futureAppointmentDbRowSchema.parse(futureResult.rows[0])

    if (!is_future) {
        return{valid: false, message: 'Appointments can only be booked for future timeframes in Costa Rica time'}
    }

    return {valid: true}
}







//=======================================================================================
//counting this package’s non-cancelled reservations on the requested date and comparing that count with max_daily_bookings
export async function checkDailyBookingLimit(
    appointmentDate: string,
    packageId: number,
    maxDailyBookings: number | null,
    db: AvailabilityDb,
    excludeReservationId?: number
): Promise<AvailabilityValidationResponse> {

    if (maxDailyBookings === null) {
        return { valid: true }
    }

    const reservationCount = await db.query(`
        SELECT COUNT(*)::int AS reservation_count
        FROM reservations
        WHERE appointment_date = $1
        AND package_id = $2
        AND status != 'cancelled'
        AND ($3::int IS NULL OR id != $3::int);
    `, [
        appointmentDate,
        packageId,
        excludeReservationId ?? null
    ])

    const { reservation_count } = 
        reservationCountDbRowSchema.parse(reservationCount.rows[0])

    if (reservation_count >= maxDailyBookings) {
        return {
            valid: false,
            message: 'The daily booking limit has been reached'
        }
    }

    return { valid: true }
}
    //===============================================================




//========================================================================
    

export async function getExistingReservations(
    appointmentDate: string,
    db: Pool | PoolClient,
    excludeReservationId?: number
): Promise<ReservationTimeDbRows> {

    const result = await db.query(`
        SELECT appointment_time, booking_duration_minutes
        FROM reservations
        WHERE appointment_date = $1
        AND status != 'cancelled'
        AND ($2::int IS NULL OR id != $2::int);
    `, [
        appointmentDate,
        excludeReservationId ?? null
    ])

    return reservationTimeDbRowsSchema.parse(result.rows)
}


//Check overlapping appointments

export function checkAppointmentCapacity(
    existingReservations: ReservationTimeDbRows, 
    durationMinutes:number,
    appointmentTime: string
): AvailabilityValidationResponse {       

    const reservationTimes: {
        startTime: number
        endTime: number
    }[] = []

    const [hours = 0, min = 0] = appointmentTime.split(':').map(Number)

    for (const reservation of existingReservations) {
        const [hours = 0,minutes = 0] = reservation.appointment_time.split(':').map(Number)
        const startTime = hours * 60 + minutes
        const endTime = startTime + reservation.booking_duration_minutes

        reservationTimes.push({startTime, endTime})
    }

    const newReservationStart = hours * 60 + min
    const newReservationEnd = newReservationStart + durationMinutes

    for(let minute = newReservationStart; minute < newReservationEnd; minute++) {
        let activeCount = 0
        for (const reservation of reservationTimes) {
            if (reservation.startTime <= minute && minute < reservation.endTime)
                activeCount += 1
        }

        if (activeCount >= MAX_SIMULTANEOUS_APPOINTMENTS) {
            return {valid: false, message: 'There are no more appointments available for this time frame'}
        }
    }
    return {valid: true}
}

//=======================================================================================