

export default {
    testEnvironment: 'node',

    extensionsToTreatAsEsm: ['.ts'],

    transform: {},

    testMatch: [
        '<rootDir>/src/backend/tests/**/*.test.ts'
    ],

    coverageProvider: 'v8'
}