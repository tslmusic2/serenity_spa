import { reservationCountDbRowSchema, reservationTimeDbRowsSchema } from "../../zod-schema/reservationsZodSchema.ts"
import { CLOSING_HOUR, LATEST_START_HOUR, OPENING_HOUR } from "../config/businessConfig.ts"
import type { AvailabilityValidationResponse } from "../types/types.ts"



//time must be between 9 and 18:00   but 17:00 for 2hr packages  and 14:00 for 5hr packages
export function appointmentDuringOpen(
    appointmentTime:string
): AvailabilityValidationResponse {
    const [hours = 0, min = 0] = appointmentTime.split(':').map(Number)
    if(hours < OPENING_HOUR || hours > LATEST_START_HOUR) {
        return {valid: false, message: `appointmentTime must be between ${OPENING_HOUR} and ${LATEST_START_HOUR}`}
      
    }
    if (min !== 0) {
        return {valid: false, message: 'appointmentTime mimutes must be on the hour(:00)'}
    }

    return {valid: true}
}



    //checks appointment will end before close
            if (hours * 60 + duration_minutes > CLOSING_HOUR * 60) {
                return {valid: false, message: `appointment would finish after close.  appointment must finish by ${CLOSING_HOUR}`}
            }




//=======================================================================================
//counting this package’s non-cancelled reservations on the requested date and comparing that count with max_daily_bookings
export async function compareMaxDailyBookings(
    appointmentDate:string, 
    packageId:number,
    max_daily_bookings:number) {
        const reservationCount = await client.query(`
                SELECT COUNT(*)::int AS reservation_count
                FROM reservations
                WHERE appointment_date = $1
                AND package_id = $2
                AND status != 'cancelled';
            `, [appointmentDate, id])

        const { reservation_count } = reservationCountDbRowSchema.parse(reservationCount.rows[0])


        if (max_daily_bookings !== null && 
            reservation_count >= max_daily_bookings
        ) {
            return {valid: false, message: 'There are no more appointments available on the requested date for your requested package'}
        }
}
    //===============================================================




//========================================================================
    //Check overlapping appointments
            const appointmentCount = await client.query(`
                    SELECT appointment_time, booking_duration_minutes FROM reservations
                        WHERE appointment_date = $1
                        AND status != 'cancelled'
                `, [appointmentDate])
    
            const existingReservations = reservationTimeDbRowsSchema.parse(
                    appointmentCount.rows
                )
    
            const reservationTimes: {
                startTime: number
                endTime: number
            }[] = []
    
            for (const reservation of existingReservations) {
                const [hours = 0,minutes = 0] = reservation.appointment_time.split(':').map(Number)
                const startTime = hours * 60 + minutes
                const endTime = startTime + reservation.booking_duration_minutes
    
                reservationTimes.push({startTime, endTime})
            }
    
            const newReservationStart = hours * 60 + min
            const newReservationEnd = newReservationStart + duration_minutes
    
            for(let minute = newReservationStart; minute < newReservationEnd; minute++) {
                let activeCount = 0
                for (const reservation of reservationTimes) {
                    if (reservation.startTime <= minute && minute < reservation.endTime)
                        activeCount += 1
                }
    
                if (activeCount >= MAX_SIMULTANEOUS_APPOINTMENTS) {
                    await client.query('ROLLBACK')
                    res.status(409).json({message: 'There are no more appointments available for this time frame'})
                    return
                }
            }

//=======================================================================================