import { pool } from './data/database.js'
import express from 'express'
import session from 'express-session'
import cors from 'cors'
import connectPgSimple from 'connect-pg-simple'
import type { Response } from 'express'

import { stripeWebhook } from './handlers/payments/stripeWebhook.ts'
import { packagesRouter } from './routers/packagesRouters.ts'
import { reservationsRouter } from './routers/reservationsRouters.ts'
import { errorHandler } from './middleware/errorHandler.ts'
import { authRouter } from './routers/authRouters.ts'
import { createCsrfProtection } from './middleware/csrfProtection.ts'
import { globalLimiter } from './middleware/limiters/globalLimiter.ts'
import { adminRouter } from './routers/adminRouters.ts'
import { contactRouter } from './routers/contactRouter.ts'


const app = express()

const PORT = 8000


const frontendOrigin = process.env.FRONTEND_ORIGIN

if (!frontendOrigin) {
    throw new Error('FRONTEND_ORIGIN is not configured')
}

app.use(cors({
    origin: new URL(frontendOrigin).origin,
    credentials: true
}))

// Stripe webhook
app.post(
    '/api/payments/webhook',
    express.raw({
        type: 'application/json',
        limit: '256kb'
    }),
    stripeWebhook
)

app.use('/api', globalLimiter)
app.use(express.json())


//-----------------Sessions------------------------
const secret = process.env.SESSION_SECRET

if (!secret) {
     throw new Error('SESSION_SECRET is not configured')
}

const PgSessionStore = connectPgSimple(session)

const sessionStore = new PgSessionStore({
    pool: pool
})

app.use(session({
     store: sessionStore,
     secret: secret,
     resave: false,
     rolling: true,
     saveUninitialized: false,
     cookie: {
        httpOnly: true,
        secure: false,  
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 2
     }
}))
//-------------------------------

app.use(createCsrfProtection(frontendOrigin))

app.use('/api/auth', authRouter)
app.use('/api/packages', packagesRouter)
app.use('/api/admin', adminRouter)
app.use('/api/reservations', reservationsRouter)
app.use('/api/contact', contactRouter)




app.use((_req, res:Response) => {
    res.status(404).json({message: 'Endpoint not found'}) 
})

app.use(errorHandler)

app.listen(PORT, () => console.log(`Connected on port: ${PORT}`))