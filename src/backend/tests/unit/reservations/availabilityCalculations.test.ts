import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import { 
    appointmentEndsBeforeClose, 
    appointmentDuringOpenHours,
    checkAppointmentCapacity,
    checkDailyBookingLimit,
    getExistingReservations, 
    isDateInFuture
} from '../../../utilities/availabilityCalculations.ts'
import { reservationTimeDbRowsSchema, type ReservationTimeDbRows } from '../../../../zod-schema/reservationsZodSchema.ts'
import type { AvailabilityDb } from '../../../types/types.ts'
import { ZodError } from 'zod'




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




//==================  checkDailyBookingLimit()  ==================================

describe('checkDailyBookingLimit', () => {

    test('Accepts a reservation when the daily limit has not been reached', async () => {

        // Arrange
        const query = jest.fn<AvailabilityDb['query']>()

        query.mockResolvedValue({
            rows: [{ reservation_count: 2 }]
        })

        const db: AvailabilityDb = { query }


        // Act
        const result = await checkDailyBookingLimit(
            '2027-01-15',
            3,
            5,
            db
        )


        // Assert
        expect(result.valid).toBe(true)

        expect(query).toHaveBeenCalledTimes(1)

        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('COUNT(*)'),
            ['2027-01-15', 3, null]
        )
    })


    test('Rejects a reservation when the daily limit has been reached', async () => {

        const query = jest.fn<AvailabilityDb['query']>()

        query.mockResolvedValue({ rows: [{reservation_count: 5}] })

        const db: AvailabilityDb = { query }

        const result = await checkDailyBookingLimit(
            '2027-01-15',
            3,
            5,
            db
        )

        expect(result.valid).toBe(false)
        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('COUNT(*)'),
            ['2027-01-15', 3, null]
        )
    })


    test('Rejects a reservation when the daily limit has been exceeded', async () => {

        const query = jest.fn<AvailabilityDb['query']>()

        query.mockResolvedValue({ rows: [{reservation_count: 6}] })

        const db: AvailabilityDb = { query }

        const result = await checkDailyBookingLimit(
            '2027-01-15',
            3,
            5,
            db
        )

        expect(result.valid).toBe(false)
        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('COUNT(*)'),
            ['2027-01-15', 3, null]
        )
    })

    test('Accepts a reservation when the database limit is null', async () => {

        const query = jest.fn<AvailabilityDb['query']>()

        const db:AvailabilityDb = { query }


        const result = await checkDailyBookingLimit(
            '2027-01-15',
            3,
            null,
            db
        )

        expect(result).toEqual({valid: true})
        expect(query).not.toHaveBeenCalled()

    })


    test('Propagates a database connection error', async () => {

        // Arrange
        const query = jest.fn<AvailabilityDb['query']>()

        query.mockRejectedValue(
            new Error('Database connection failed')
        )

        const db: AvailabilityDb = { query }


        // Act and Assert
        await expect(
            checkDailyBookingLimit(
                '2027-01-15',
                3,
                5,
                db
            )
        ).rejects.toThrow('Database connection failed')

        expect(query).toHaveBeenCalledTimes(1)
    })

    test('Rejects malformed reservation count data', async () => {
        
        const query = jest.fn<AvailabilityDb['query']>()

        query.mockResolvedValue({ rows: [{unexpected_field: 5}] })

        const db: AvailabilityDb = { query }

        await expect(checkDailyBookingLimit(
            '2027-01-15',
                3,
                5,
                db
        )).rejects.toThrow(ZodError)

        expect(query).toHaveBeenCalledTimes(1)
    })


    test('Accepts an updated reservation and passes the excluded reservation ID', async () => {

        const query = jest.fn<AvailabilityDb['query']>()

        query.mockResolvedValue({rows: [{reservation_count: 4}]})

        const db = { query}

        const result = await checkDailyBookingLimit(
            '2027-01-15',
            3,
            5,
            db,
            12
        )

        expect(result).toEqual({valid: true})
        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('COUNT(*)'), 
            ['2027-01-15', 3, 12]
        )
    })

})


//======================= getExistingReservations() Tests=================================
describe('getExistingReservations', () => {

    const query = jest.fn<AvailabilityDb['query']>()

    const db:AvailabilityDb = { query }

    beforeEach(() => {
        query.mockReset()
    })


    test('Returns validated existing reservations', async () => {

        // Arrange
        const reservations = [
            {
                appointment_time: '09:00:00',
                booking_duration_minutes: 60
            },
            {
                appointment_time: '10:00:00',
                booking_duration_minutes: 120
            }
        ]

        query.mockResolvedValue({rows: reservations})


        // Act
        const result = await getExistingReservations(
            '2027-01-15',
            db
        )


        // Assert
        expect(result).toEqual(reservations)

        expect(query).toHaveBeenCalledTimes(1)

        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('FROM reservations'),
            ['2027-01-15', null]
        )
    })


    test('Returns an empty array when no reservations exist', async () => {

        query.mockResolvedValue({rows: [] })

        const result = await getExistingReservations(
            '2027-01-15',
            db,
        )

        expect(result).toEqual([])
        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('FROM reservations'), 
                ['2027-01-15', null]
        )
    })

    test('verify the function accepts an excluded reservation', async () => {

        const reservations = [
            {
                appointment_time: '09:00:00',
                booking_duration_minutes: 60
            },
            {
                appointment_time: '10:00:00',
                booking_duration_minutes: 120
            }
        ]

        query.mockResolvedValue({rows: reservations})

        const result = await getExistingReservations(
            '2027-01-15',
            db,
            12
        )

        expect(result).toEqual(reservations)
        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('FROM reservations'), 
            ['2027-01-15', 12])
    })

    test('verify the function rejects a malformed database return', async () => {
        
        query.mockResolvedValue({
            rows: [
                {
                    appointment_time: '09:00:00'
                }
            ]
        })

        await expect(getExistingReservations(
            '2027-01-15',
            db,
        )).rejects.toThrow(ZodError)

        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('FROM reservations'),
            ['2027-01-15',  null]
        )

    })

    test('Propagates a database connection error', async () => {

        query.mockRejectedValue(new Error('Database connection failed'))

        await expect(getExistingReservations(
            '2027-01-15',
            db,
        )).rejects.toThrow('Database connection failed')

        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('FROM reservations'),
            ['2027-01-15', null]
        )
    })
})



//========================== isDateInFuture() TESTS =========================

describe('isDateInFuture', () => {

    const query = jest.fn<AvailabilityDb['query']>()

    const db = { query }

    beforeEach(() => {
        query.mockReset()
    })

    const appointmentScenarios = [
        { name: 'future appointment', isFuture: true  },
        { name: 'non future appointment', isFuture: false }
    ]

    test.each(appointmentScenarios)(
        'Correctly validates a $name', async ({isFuture}) => {

        query.mockResolvedValue({
            rows: [{ is_future: isFuture }]
        })
        
        const result = await isDateInFuture(
            db,
            '2027-01-15',
            '10:00'
        )

        expect(result.valid).toBe(isFuture)
        if (!result) {
            expect(result).toMatchObject({
                valid: false,
                message: expect.any(String)
            })
        }
        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('America/Costa_Rica'),
            ['2027-01-15', '10:00']
        )
    })

    test('Rejects invalid is_future data type', async () => {

        query.mockResolvedValue( {rows: [{ is_future: 'true' }]})

        await expect(isDateInFuture(
            db,
            '2027-01-15',
            '10:00'
        )).rejects.toThrow(ZodError)

        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('America/Costa_Rica'),
            ['2027-01-15', '10:00']
        )

    })


    test('Rejects a missing is_future property', async () => {

        query.mockResolvedValue({rows: [{}]})

        await expect(isDateInFuture(
            db,
            '2027-01-15',
            '10:00'
        )).rejects.toThrow(ZodError)

        expect(query).toHaveBeenCalledTimes(1)
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining('America/Costa_Rica'),
            ['2027-01-15', '10:00']
        )

    })


    test('Propagates a database connection error', async () => {

        query.mockRejectedValue(new Error('Database connection failed'))

        await expect(isDateInFuture(
            db,
            '2027-01-15',
            '10:00'
        )).rejects.toThrow('Database connection failed')

        expect(query).toHaveBeenCalledTimes(1)
    })
})



