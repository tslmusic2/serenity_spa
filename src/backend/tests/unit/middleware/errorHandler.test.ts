import { describe, test, expect, jest, afterEach } from '@jest/globals'
import type { Request, Response } from 'express'
import { errorHandler } from '../../../middleware/errorHandler.ts'


describe('errorHandler', () => {

    afterEach(() => {
        jest.restoreAllMocks()
    })


    test('Logs the error and returns a 500 response', () => {

        // Arrange

        const error = new Error('Database connection failed')

        const req = {
            method: 'GET',
            originalUrl: '/api/reservations'
        } as unknown as Request

        const status = jest.fn().mockReturnThis()
        const json = jest.fn()

        const res = {
            headersSent: false,
            status,
            json
        } as unknown as Response

        const next = jest.fn<(error?: unknown) => void>()

        const consoleSpy = jest.spyOn(console, 'error')
            .mockImplementation(() => { })


        // Act

        errorHandler(error, req, res, next)


        // Assert

        expect(consoleSpy).toHaveBeenCalledWith(
            'GET',
            '/api/reservations',
            error
        )

        expect(status).toHaveBeenCalledWith(500)

        expect(json).toHaveBeenCalledWith({
            message: 'Internal server error'
        })

        expect(next).not.toHaveBeenCalled()
    })


    test('Delegates the error when response headers have already been sent', () => {

        const error = new Error('Error Message')

        const req = {
            method: 'GET',
            originalUrl: '/api/reservations'
        } as unknown as Request

        const status = jest.fn().mockReturnThis()
        const json = jest.fn()

        const res = {
            headersSent: true,
            status,
            json
        } as unknown as Response

        const next = jest.fn<(error?: unknown) => void>()

        const consoleSpy = jest.spyOn(console, 'error')
            .mockImplementation(() => { })


        errorHandler(error, req, res, next)


        expect(next).toHaveBeenCalledWith(error)
        expect(status).not.toHaveBeenCalled()
        expect(json).not.toHaveBeenCalled()
        expect(consoleSpy).not.toHaveBeenCalled()
    })

})