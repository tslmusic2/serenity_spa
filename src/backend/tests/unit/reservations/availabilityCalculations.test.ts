import { describe, test, expect, beforeEach } from '@jest/globals'
import { 
    appointmentEndsBeforeClose, 
    appointmentDuringOpenHours,
    checkAppointmentCapacity 
} from '../../../utilities/availabilityCalculations.ts'
import type { ReservationTimeDbRows } from '../../../../zod-schema/reservationsZodSchema.ts'


describe('appointmentEndsBeforeClose', () => {

    test('Accepts an appointment ending exactly at closing time', () => {

        // Arrange
        const appointmentTime = '17:00'
        const durationMinutes = 120

        // Act
        const result = appointmentEndsBeforeClose(
            appointmentTime,
            durationMinutes
        )

        // Assert
        expect(result).toEqual({
            valid: true
        })
    })

    test('Rejects an appointment that finishes one minute after closing', () => {

        const appointmentTime = '17:00'
        const durationMinutes = 121

        const result = appointmentEndsBeforeClose(appointmentTime, durationMinutes)

        expect(result).toMatchObject({
            valid: false,
            message: expect.any(String)
        })
    })

    test('Accept a five-hour package starting at 14:00.', () => {
        const appointmentTime = '14:00'
        const durationMinutes = 300

        const result = appointmentEndsBeforeClose(appointmentTime, durationMinutes)

        expect(result).toEqual({
            valid: true
        })
    })
})


//------------------------------------------
describe('appointmentDuringOpenHours', () => {

    const appointmentTimes = [
        { time: '09:00', expected: true },
        { time: '12:00', expected: true },
        { time: '08:00', expected: false },
        { time: '19:00', expected: false },
        { time: '18:00', expected: true },
        { time: '10:30', expected: false },
        { time: '09:01', expected: false },
        { time: '17:59', expected: false },
    ]

    test.each(appointmentTimes)(
        'Returns $expected for an appointment at $time',
        ({ time, expected }) => {

            const result = appointmentDuringOpenHours(time)

            expect(result.valid).toBe(expected)

            if(!expected) {
                expect(result).toEqual({
                    valid: false,
                    message: expect.any(String)
                })
            }
        }
    )
})


//-------------------------------
describe('checkAppointmentCapacity', () => {
    let existingReservations: ReservationTimeDbRows

    beforeEach(() => {

        existingReservations = [
            {appointment_time: '09:00:00', booking_duration_minutes: 120},
            {appointment_time: '09:00:00', booking_duration_minutes: 120},
            {appointment_time: '10:00:00', booking_duration_minutes: 60},
            {appointment_time: '10:00:00', booking_duration_minutes: 60}
        ]
    })

    test('Rejects an appointment when capacity is reached partway through', () => {

        const result = checkAppointmentCapacity(
            existingReservations,
            120,
            '09:00'
        )

        expect(result).toMatchObject({
            valid: false,
            message: expect.any(String)
        })
    })

    test('Accepts a reservation when no reservations exist', () => {
        existingReservations = []

        const result = checkAppointmentCapacity(
            existingReservations,
            120,
            '09:00'
        )

        expect(result.valid).toBe(true)
    })

    test('Accepts when only three reservations exist', () => {
        existingReservations.pop()

        const result = checkAppointmentCapacity(
            existingReservations,
            120,
            '09:00'
        )

        expect(result.valid).toBe(true)
    })

    test('Accepts when previous appointments have just finished', () => {
        
        const result = checkAppointmentCapacity(
            existingReservations,
            60,
            '11:00'
        )

        expect(result.valid).toBe(true)
    })

    test('Accepts when an appointment ends before capacity is reached', () => {
        
        const result = checkAppointmentCapacity(
            existingReservations,
            60,
            '09:00'
        )

        expect(result.valid).toBe(true)
    })

})


//------------------------------------------------