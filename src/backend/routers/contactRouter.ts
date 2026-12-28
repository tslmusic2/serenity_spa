import express from 'express'
import { postContactMessage } from '../handlers/contact/postContactMessage.ts'
import { contactPostLimiter } from '../middleware/limiters/contactRateLimiters.ts'


export const contactRouter = express.Router()


contactRouter.post('/', contactPostLimiter , postContactMessage) //contact form submit rout