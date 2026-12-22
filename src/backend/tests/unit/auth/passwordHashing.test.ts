import { describe, test, expect, beforeAll } from '@jest/globals'
import argon2 from 'argon2'


describe('Argon2 password hashing', () => {

    const password = 'TestPassword123!'
    let password_hash: string

    beforeAll(async () => {
        password_hash = await argon2.hash(password)
    })

    test('Argon2 hashes and verifies a valid password', async () => {

        const result = await argon2.verify(password_hash, password)

        expect(password_hash).not.toBe(password)
        expect(result).toBe(true)
    })

    test('Argon2 rejects verification with a malformed hash', async () => {

        const invalidHash = 'not-a-valid-hash'

        await expect(
            argon2.verify(invalidHash, password)
        ).rejects.toThrow()
    })

    test('Argon2 returns false when verifying an incorrect password', async () => {

        const result = await argon2.verify(password_hash, 'WrongPassword123!')

        expect(result).toBe(false)
    })
})