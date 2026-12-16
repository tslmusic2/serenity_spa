import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import argon2 from 'argon2'

const password = 'TestPassword123!'
let password_hash: string

before(async () => {
    password_hash = await argon2.hash(password)
})

test('Argon2 hashes and verifies a valid password', async () => {

    const result = await argon2.verify(password_hash, password)

    assert.notEqual(password_hash, password)

    assert.equal(result, true)
})

test('Argon2 rejects verification with a malformed hash', async () => {

    const invalidHash = 'not-a-valid-hash'

    await assert.rejects(
        () => argon2.verify(invalidHash, password),
        Error
    )
})

test('Argon2 returns false when verifying an incorrect password', async () => {

    assert.equal(await argon2.verify(password_hash, 'WrongPassword123!'), false)
})