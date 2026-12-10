import http from 'node:http'
import { pool } from './data/database.js'
import { sendJson } from './utilities/responses.js'
import { getReqBody } from './utilities/getReqBody.js'
import { isValidISODate } from './utilities/isValidJsonObject.ts'

import express from 'express'
import cors from 'cors'

import { packagesRouter } from './routers/packagesRouters.ts'
import { reservationsRouter } from './routers/reservationsRouters.ts'


const app = express()

const PORT = 8000

app.use(cors())
app.use(express.json())


const ADMIN_API_KEY = process.env.ADMIN_API_KEY
if (!ADMIN_API_KEY) {
     throw new Error('ADMIN_API_KEY is missing')
}

app.use('/api/packages', packagesRouter)
app.use('api/reservations', reservationsRouter)


res.status(409).json({message: 'URL could not be found'})


app.listen(PORT, () => console.log(`Connected on port: ${PORT}`))