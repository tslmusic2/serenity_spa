import express from 'express'
import { requireAuth } from '../middleware/requireAuth.ts'
import { registerUser } from '../handlers/auth/registerUser.ts'
import { requireAdmin } from '../middleware/requireAdmin.ts'
import { logoutUser } from '../handlers/auth/logoutUser.ts'
import { loginUser } from '../handlers/auth/loginUser.ts'



export const authRouter = express.Router()

// PUBLIC ROUTE
authRouter.post('/login', loginUser) //login user
authRouter.post('/logout', logoutUser) //logout user

// ADMIN ROUTES
authRouter.post('/register', requireAuth, requireAdmin, registerUser) //register user

