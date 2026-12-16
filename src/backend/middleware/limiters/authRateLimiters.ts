import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { loginUserSchema } from '../../../zod-schema/authZodSchema.ts'
import type { Request } from "express";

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


//=========== Login Limiters ===================
export const loginIpLimiter = rateLimit({
    windowMs: 15* MINUTE,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        message: 'Too many login attempts. Please try again later'
    }
})

export const loginAccountLimiter = rateLimit({
    windowMs: 15 * MINUTE,
    limit: 8,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    
    keyGenerator: (req) => {
        const parsed = loginUserSchema.safeParse(req.body)

        if (!parsed.success) {
            return `ip:${ipKeyGenerator(
                req.ip ?? req.socket.remoteAddress ?? 'unknown'
            )}`
        }

        return `email:${parsed.data.email}`
    },

    message: {
        message: 'Too many login attempts. Please try again later'
    }
})



//========== Registration Limiters =========================

export const registrationLimiter = rateLimit({
    windowMs: 15 * MINUTE,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req:Request) => {
        const userId = req.session.userId

        if (userId === undefined) {
            throw new Error(
                'registrationLimiter requires an authenticated user'
            )
        }
        return `user:${userId}`
    },
    
    message: {
        message: 'Too many account creation attempts. Please try again later'
    }
})