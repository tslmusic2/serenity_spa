import express from 'express'
import { requireAuth } from '../middleware/requireAuth.ts'
import { registerUser } from '../handlers/auth/registerUser.ts'
import { requireAdmin } from '../middleware/requireAdmin.ts'
import { logoutUser } from '../handlers/auth/logoutUser.ts'
import { loginUser } from '../handlers/auth/loginUser.ts'
import { 
    loginAccountLimiter, 
    loginIpLimiter, 
    registrationLimiter 
} from '../middleware/limiters/authRateLimiters.ts'
import { loginThrottler } from '../middleware/throttlers/authThrottlers.ts'



export const authRouter = express.Router()

// PUBLIC ROUTE
authRouter.post('/login', 
    loginIpLimiter, 
    loginAccountLimiter, 
    loginThrottler,
    loginUser) //login user
    
authRouter.post('/logout', logoutUser) //logout user

// ADMIN ROUTES
authRouter.post('/register', 
    requireAuth, 
    requireAdmin, 
    registrationLimiter, 
    registerUser
) //register user

