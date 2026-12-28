import { rateLimit } from 'express-rate-limit'


const MINUTE = 60 * 1000
export const contactPostLimiter = rateLimit({
    identifier: 'contact-form',
    windowMs: 15 * MINUTE,
    limit: 3,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        message: 'Too many contact requests. Please try again later.'
    }
})