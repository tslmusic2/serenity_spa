import { rateLimit } from 'express-rate-limit' 
import type { Request } from 'express'

const MINUTES = 60 * 1000

export const reservationsPostRateLimiter = rateLimit({
    identifier: 'reservation-creation',
    windowMs: 15 * MINUTES,
    limit: 8,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        message: 'Too many reservation requests. Please try again later.'
    }
})


export const reservationAvailabilityLimiter = rateLimit({
    identifier: 'reservation-availability',
    windowMs: MINUTES,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        message: 'Too many availability requests. Please try again later.'
    }
})




export const reservationsModificationLimiter = rateLimit({
    identifier: 'reservation modification',
    windowMs: 15 * MINUTES,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req:Request) => {
        const userId = req.session.userId

        if (userId === undefined) {
            throw new Error('reservationsModificationLimiter requires an authenticated user')
        }

        return `user: ${userId}`
    },

    message: { 
        message: 'Too many reservation modification requests. Please try again later.'
    }

})