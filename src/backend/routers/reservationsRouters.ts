import express from 'express'
import { postNewReservation } from '../handlers/reservations/postNewReservation.ts'


export const reservationsRouter = express.Router()


reservationsRouter.get('/')  //user can get their reservations
reservationsRouter.get('/:id') //user can get a single reservation
reservationsRouter.post('/', postNewReservation)
reservationsRouter.patch('/:id') //user can change a reservation
reservationsRouter.patch('/cancel') //user can cancel a reservation