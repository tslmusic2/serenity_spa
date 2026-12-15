import { rateLimit } from "express-rate-limit";
import type { Request } from "express";

const MINUTES = 60 * 1000


export const packageModificationLimiter = rateLimit({
    identifier: 'package-modification',
    windowMs: 15 * MINUTES,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req:Request) => { 
        const userId = req.session.userId

        if (userId === undefined) {
            throw new Error(
                'packageModificationLimiter requires an authenticated user'
            )
        }
        return `user:${userId}`
    },

    message: {
        message: 'Too many package modification requests. Please try again later'
    }
})