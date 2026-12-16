import { test, describe, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { authenticatedUserSchema, loginDbUserRowSchema, loginUserSchema, userRegisterSchema } from '../../../../zod-schema/authZodSchema.ts'
import { ZodError } from 'zod'



test('loginUserSchema accepts valid data and normalizes email', () => {

    // Arrange
    const loginData = {
        email: '  Admin@Example.COM  ',
        password: 'ExamplePassword123!'
    }

    // Act
    const result = loginUserSchema.safeParse(loginData)

    // Assert
    assert.ok(result.success)

    assert.equal(result.data.email, 'admin@example.com')

    assert.equal(result.data.password, loginData.password)
})


test('loginUserSchema rejects an invalid email', () => {
    const loginData = {
        email: 'invalid-email',
        password: 'ExamplePassword123!'
    }

    const result = loginUserSchema.safeParse(loginData)


    assert.ok(!result.success)
    assert.ok(result.error.issues.some(issue => issue.path[0] === 'email'))
})


test('loginUserSchema rejects request with a missing password', () => {
    const loginData = {
        email: 'admin@example.com'
    }

    const result = loginUserSchema.safeParse(loginData)
    assert.ok(!result.success)

    assert.ok(result.error.issues.some(issue => issue.path[0] === 'password'))
})



const invalidPasswordTypes = [
    { name: 'number', value: 123456 },
    { name: 'boolean', value: true },
    { name: 'null', value: null },
    { name: 'array', value: ['password'] },
    { name: 'object', value: { password: 'example' } }
]

for (const { name, value } of invalidPasswordTypes) {

    test(`loginUserSchema rejects a password of type ${name}`, () => {
        const loginData = {
            email: 'admin@example.com',
            password: value
        }

        const result = loginUserSchema.safeParse(loginData)

        assert.ok(!result.success)

        assert.ok(
            result.error.issues.some(issue => issue.path[0] === 'password')
        )
    })
}


const emails = [
    {name: 'number', value: 12345},
    {name: 'boolean', value: true},
    {name: 'null', value: null},
    {name: 'array', value: ['admin@example.com']},
    {name: 'string', value: ''}
]

for (const {name, value} of emails) {

    test(`loginUserSchema rejects an email of type ${name}`, () => {

        const loginData = {
            email: value,
            password: 'Testpassword1!'
        }


        const result = loginUserSchema.safeParse(loginData)

        assert.ok(!result.success)

        assert.ok(result.error.issues.some(issue => issue.path[0] === 'email'))
    })
}


const passwordLengths = [
    {length: 7, value: 'a'.repeat(7), expected: false},
    {length: 8, value: 'a'.repeat(8), expected: true},
    {length: 100, value: 'a'.repeat(100), expected: true},
    {length: 101, value: 'a'.repeat(101), expected: false}
]

for (const {length, value, expected} of passwordLengths) {
    test(`loginUserSchema ${expected ? 'accepts' : 'rejects'} a ${length} character password`, () => {

        const loginData = {
            email: 'testemail@email.com',
            password: value
        }

        const result = loginUserSchema.safeParse(loginData)

        assert.equal(result.success, expected)

    })
}



//=========== userRegisterSchema =========================

test('userRegisterSchema accepts valid employee registration data', () => {
    const registrationData = {
        email: '  Employee@Example.COM  ',
        password: 'ExamplePassword123!',
        role: 'employee'
    }

    const result = userRegisterSchema.safeParse(registrationData)

    assert.ok(result.success)

    assert.deepEqual(result.data, {
        email: 'employee@example.com',
        password: 'ExamplePassword123!',
        role: 'employee'
    })
})


const invalidRoles = [
    {name: 'customer', value: 'customer'},
    {name: 'manager', value: 'manager'},
    {name: 'Admin', value: 'Admin'},
    {name: 'empty string', value: ''},
    {name: 'number', value: 123},
    {name: 'null', value: null}
]

for (const {name, value} of invalidRoles) {
    test(`userRegisterSchema rejects ${name} for role`, () => {
        
        const registrationData = {
            email: 'testemail@email.com',
            password: 'Testpassword123!',
            role: value
        }

        const result = userRegisterSchema.safeParse(registrationData)

        assert.ok(!result.success)
        assert.ok(result.error.issues.some(issue => issue.path[0] === 'role'))
    })
}


const passwordBoundaries = [
    {name: '7 character', value: 'Abcd12!', expected: false},
    {name: '8 character', value: 'Abcd123!', expected: true},
    {name: '100 character', value: 'Abcd123!'+ 'a'.repeat(92), expected: true},
    {name: '101 character', value: 'Abcd123!'+ 'a'.repeat(93), expected: false},
    {name: 'unsupported emoji', value: 'Abcd123!😀', expected: false},
    {name: 'standard', value: 'TestPassword123!', expected: true},
    {name: 'empty ', value: '', expected: false},
    {name: 'incorrect data type', value: 1234567890, expected: false}
]

for (const {name, value, expected} of passwordBoundaries) {
    test(`userRegisterSchema ${expected ? 'accepts' : 'rejects'} a ${name} password`, () => {

        const registrationData = {
            email: 'testemail@email.com',
            password: value,
            role: 'admin'
        }

        const result = userRegisterSchema.safeParse(registrationData)


        assert.equal(result.success, expected)

        if (!result.success) {
            assert.ok(result.error.issues.some(issues => issues.path[0] === 'password'))
        }
    })
}


test('userRegisterSchema rejects an unexpected property', () => {
    const registrationData = {
        email: 'testemail@email.com',
        password: 'TestPassword123!',
        role: 'employee',
        id: 25
    }

    const result = userRegisterSchema.safeParse(registrationData)

    assert.ok(!result.success)
    assert.ok(
        result.error.issues.some(issue =>
            issue.code === 'unrecognized_keys' &&
            issue.keys.includes('id')
        )
    )
})


//====================assert.throw() tests =============================

test('loginDbUserRowSchema throws when the user ID is negative', () => {

    const databaseRow = {
        id: -1,
        password_hash: 'example-password-hash'
    }

    assert.throws(
        () => loginDbUserRowSchema.parse(databaseRow), ZodError)
})

test('loginDbUserRowSchema throws error when password_hash is missing', () =>{
    const databaseRow = {
        id: 5
    }

    assert.throws(() => loginDbUserRowSchema.parse(databaseRow), ZodError)
})

test('loginDbUserRowSchema doesnt throw error with a valid id and password', () => {
    const databaseRow = {
        id: 5,
        password_hash: 'example-password-hash'
    }

    const result = loginDbUserRowSchema.parse(databaseRow)
    assert.deepEqual(result, databaseRow)
})



//====================authenticatedUserSchema Tests====================

const usersArray= [
    { id: 5, role: 'admin', expected: true},	//Valid
    { id: 5, role: 'employee', expected: true },	//Valid
    { id: 5, role: 'customer', expected: false },	//Throws ZodError
    { id: 0, role: 'admin', expected: false }	//Throws ZodError
]

for (const {id, role, expected} of usersArray) {
    test(`authenticatedUserSchema ${expected ? 'accepts' : 'rejects'} user`, () => {
        const userData = {
            id: id,
            role: role
        }

        if (expected) {
            const result = authenticatedUserSchema.safeParse(userData)

            assert.deepEqual(result.success, expected)
        }
        if (!expected) {
            assert.throws(() => authenticatedUserSchema.parse(userData), ZodError)
        } 
    })
}



//=========================lifecycle hook testing========================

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

        assert.equal(result.role, 'admin')
    })

    test('Rejects registration with an invalid email', () => {

        registrationData.email = 'invalid-email'

        const result = userRegisterSchema.safeParse(registrationData)

        assert.ok(!result.success)

        assert.ok(
            result.error.issues.some(issue => issue.path[0] === 'email')
        )
    })

    test('Rejects registration with an empty password', () => {
        registrationData.password = ''

        const result = userRegisterSchema.safeParse(registrationData)

        assert.ok(!result.success)
        assert.ok(
            result.error.issues.some(issue => issue.path[0] === 'password')
        )
    })
})