import { test, describe, beforeEach, expect } from '@jest/globals'
import {
    authenticatedUserSchema,
    loginDbUserRowSchema,
    loginUserSchema,
    userRegisterSchema
} from '../../../../zod-schema/authZodSchema.ts'
import { ZodError } from 'zod'


// Helper for validating Zod field errors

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


// ==================== LOGIN SCHEMA ====================

describe('loginUserSchema', () => {

    test('Accepts valid data and normalizes email', () => {

        // Arrange
        const loginData = {
            email: '  Admin@Example.COM  ',
            password: 'ExamplePassword123!'
        }

        // Act
        const result = loginUserSchema.safeParse(loginData)

        // Assert
        expect(result).toMatchObject({
            success: true,
            data: {
                email: 'admin@example.com',
                password: loginData.password
            }
        })
    })


    test('Rejects an invalid email', () => {

        const loginData = {
            email: 'invalid-email',
            password: 'ExamplePassword123!'
        }

        const result = loginUserSchema.safeParse(loginData)

        expectFieldError(result, 'email')
    })


    test('Rejects a request with a missing password', () => {

        const loginData = {
            email: 'admin@example.com'
        }

        const result = loginUserSchema.safeParse(loginData)

        expectFieldError(result, 'password')
    })


    // Invalid password data types

    const invalidPasswordTypes = [
        { name: 'number', value: 123456 },
        { name: 'boolean', value: true },
        { name: 'null', value: null },
        { name: 'array', value: ['password'] },
        { name: 'object', value: { password: 'example' } }
    ]

    test.each(invalidPasswordTypes)(
        'Rejects a password of type $name',
        ({ value }) => {

            const loginData = {
                email: 'admin@example.com',
                password: value
            }

            const result = loginUserSchema.safeParse(loginData)

            expectFieldError(result, 'password')
        }
    )


    // Invalid email data types

    const invalidEmails = [
        { name: 'number', value: 12345 },
        { name: 'boolean', value: true },
        { name: 'null', value: null },
        { name: 'array', value: ['admin@example.com'] },
        { name: 'empty string', value: '' }
    ]

    test.each(invalidEmails)(
        'Rejects an email of type $name',
        ({ value }) => {

            const loginData = {
                email: value,
                password: 'Testpassword1!'
            }

            const result = loginUserSchema.safeParse(loginData)

            expectFieldError(result, 'email')
        }
    )


    // Password length boundaries

    const passwordLengths = [
        { length: 7, value: 'a'.repeat(7), expected: false },
        { length: 8, value: 'a'.repeat(8), expected: true },
        { length: 100, value: 'a'.repeat(100), expected: true },
        { length: 101, value: 'a'.repeat(101), expected: false }
    ]

    test.each(passwordLengths)(
        'Returns $expected for a $length character password',
        ({ value, expected }) => {

            const loginData = {
                email: 'testemail@email.com',
                password: value
            }

            const result = loginUserSchema.safeParse(loginData)

            expect(result.success).toBe(expected)
        }
    )
})


// ================= REGISTRATION SCHEMA =================

describe('userRegisterSchema', () => {

    test('Accepts valid employee registration data', () => {

        const registrationData = {
            email: '  Employee@Example.COM  ',
            password: 'ExamplePassword123!',
            role: 'employee'
        }

        const result = userRegisterSchema.safeParse(
            registrationData
        )

        expect(result).toEqual({
            success: true,
            data: {
                email: 'employee@example.com',
                password: 'ExamplePassword123!',
                role: 'employee'
            }
        })
    })


    // Invalid user roles

    const invalidRoles = [
        { name: 'customer', value: 'customer' },
        { name: 'manager', value: 'manager' },
        { name: 'Admin', value: 'Admin' },
        { name: 'empty string', value: '' },
        { name: 'number', value: 123 },
        { name: 'null', value: null }
    ]

    test.each(invalidRoles)(
        'Rejects $name for role',
        ({ value }) => {

            const registrationData = {
                email: 'testemail@email.com',
                password: 'Testpassword123!',
                role: value
            }

            const result = userRegisterSchema.safeParse(
                registrationData
            )

            expectFieldError(result, 'role')
        }
    )


    // Password boundaries and supported characters

    const passwordBoundaries = [
        {
            name: '7 character',
            value: 'Abcd12!',
            expected: false
        },
        {
            name: '8 character',
            value: 'Abcd123!',
            expected: true
        },
        {
            name: '100 character',
            value: 'Abcd123!' + 'a'.repeat(92),
            expected: true
        },
        {
            name: '101 character',
            value: 'Abcd123!' + 'a'.repeat(93),
            expected: false
        },
        {
            name: 'unsupported emoji',
            value: 'Abcd123!😀',
            expected: false
        },
        {
            name: 'standard',
            value: 'TestPassword123!',
            expected: true
        },
        {
            name: 'empty',
            value: '',
            expected: false
        },
        {
            name: 'incorrect data type',
            value: 1234567890,
            expected: false
        }
    ]

    test.each(passwordBoundaries)(
        'Returns $expected for a $name password',
        ({ value, expected }) => {

            const registrationData = {
                email: 'testemail@email.com',
                password: value,
                role: 'admin'
            }

            const result = userRegisterSchema.safeParse(
                registrationData
            )

            expect(result.success).toBe(expected)

            if (!expected) {
                expectFieldError(result, 'password')
            }
        }
    )


    test('Rejects an unexpected property', () => {

        const registrationData = {
            email: 'testemail@email.com',
            password: 'TestPassword123!',
            role: 'employee',
            id: 25
        }

        const result = userRegisterSchema.safeParse(
            registrationData
        )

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
})


// ================= DATABASE USER SCHEMA =================

describe('loginDbUserRowSchema', () => {

    test('Throws when the user ID is negative', () => {

        const databaseRow = {
            id: -1,
            password_hash: 'example-password-hash'
        }

        expect(() => {
            loginDbUserRowSchema.parse(databaseRow)
        }).toThrow(ZodError)
    })


    test('Throws when password_hash is missing', () => {

        const databaseRow = {
            id: 5
        }

        expect(() => {
            loginDbUserRowSchema.parse(databaseRow)
        }).toThrow(ZodError)
    })


    test('Accepts a valid ID and password hash', () => {

        const databaseRow = {
            id: 5,
            password_hash: 'example-password-hash'
        }

        const result = loginDbUserRowSchema.parse(databaseRow)

        expect(result).toEqual(databaseRow)
    })
})


// ================ AUTHENTICATED USER SCHEMA ================

describe('authenticatedUserSchema', () => {

    const usersArray = [
        { id: 5, role: 'admin', expected: true },
        { id: 5, role: 'employee', expected: true },
        { id: 5, role: 'customer', expected: false },
        { id: 0, role: 'admin', expected: false }
    ]

    test.each(usersArray)(
        'Returns $expected for user ID $id with role $role',
        ({ id, role, expected }) => {

            const userData = {
                id,
                role
            }

            if (expected) {
                const result = authenticatedUserSchema.safeParse(
                    userData
                )

                expect(result.success).toBe(true)
            } else {
                expect(() => {
                    authenticatedUserSchema.parse(userData)
                }).toThrow(ZodError)
            }
        }
    )
})


// ==================== LIFECYCLE HOOKS ====================

describe('User registration validation', () => {

    let registrationData: {
        email: string
        password: string
        role: string
    }

    beforeEach(() => {
        registrationData = {
            email: 'employee@example.com',
            password: 'TestPassword123!',
            role: 'employee'
        }
    })


    test('Accepts valid administrator registration', () => {

        registrationData.role = 'admin'

        const result = userRegisterSchema.parse(registrationData)

        expect(result.role).toBe('admin')
    })


    test('Rejects registration with an invalid email', () => {

        registrationData.email = 'invalid-email'

        const result = userRegisterSchema.safeParse(
            registrationData
        )

        expectFieldError(result, 'email')
    })


    test('Rejects registration with an empty password', () => {

        registrationData.password = ''

        const result = userRegisterSchema.safeParse(
            registrationData
        )

        expectFieldError(result, 'password')
    })
})