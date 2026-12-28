import { test, describe, expect } from '@jest/globals'
import { postContactMessageSchema } from '../../../../zod-schema/contactZodSchema.ts'
import { ZodError } from 'zod'


function expectFieldError(result: unknown, field: string): void {
    expect(result).toMatchObject({
        success: false,
        error: {
            issues: expect.arrayContaining([
                expect.objectContaining({
                    path: [field]
                })
            ])
        }
    })
}

//accepts valid schema
//rejects 
//rejects empty object
//properly handles ZodError
describe('postContactMessageSchema', () => {

    const validContactData = {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone: '+506 1234-5678',
        topic: 'spa-packages',
        message: 'Do you offer gift certificates?'
    }


    test('Accepts and normalizes valid contact data', () => {

        const result = postContactMessageSchema.safeParse({
            ...validContactData,
            name: '  Jane Smith  ',
            email: '  Jane@Example.COM  '
        })

        expect(result.success).toBe(true)
        expect(result.data).toEqual(validContactData)
    })

    const invalidContactFields = [
        { field: 'name', value: '   ' },
        { field: 'email', value: 'invalid-email' },
        { field: 'phone', value: '123' },
        { field: 'phone', value: 'not-a-phone-number' },
        { field: 'topic', value: 'Spa Packages' },
        { field: 'message', value: 	'' },
        { field: 'message', value: '   ' },
        { field: 'message', value: 	'a'.repeat(3001)}
    ]

    test.each(invalidContactFields)(
        'Rejects an invalid $field value', ({field, value}) => {

        const result = postContactMessageSchema.safeParse({
            ...validContactData,
            [field]: value
        })

        expectFieldError(result, `${field}`)

    })

    test('Rejects an empty request body', () => {
        const result = postContactMessageSchema.safeParse({})

        expect(result.success).toBe(false)
        for (const field of ['name', 'email', 'phone', 'topic', 'message']) {
            expectFieldError(result, field)
        }
    })

    test('Rejects an unexpected property', () => {

        const invalidProperty = {
            ...validContactData,
            id: 5
        }
        
        const result = postContactMessageSchema.safeParse(invalidProperty)
        
        expect(result).toMatchObject({
            success: false,
            error: {
            issues: expect.arrayContaining([
                expect.objectContaining({
                    code: 'unrecognized_keys',
                    keys: expect.arrayContaining(['id'])
                })
            ])
            }
        })
    })

    test('Rejects a parse with invalid contact data', () => {

        expect(() => {
            postContactMessageSchema.parse({
                data: 'Invalid contact data'
            })
        }).toThrow(ZodError)

    })

})
