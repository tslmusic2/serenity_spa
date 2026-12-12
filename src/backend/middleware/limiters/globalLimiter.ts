import { rateLimit } from "express-rate-limit";


const MINUTE = 60 * 1000

export const globalLimiter = rateLimit({
    windowMs: 1 * MINUTE,
    limit: 200,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        message: 'Too many requests. Please try again later'
    }
})