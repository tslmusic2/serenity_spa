import express from 'express'
import { postNewReservation } from '../handlers/reservations/postNewReservation.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireAdmin } from '../middleware/requireAdmin.ts'
import { getReservationAvailability } from '../handlers/reservations/getAvailability.ts'
import { getReservations } from '../handlers/reservations/getReservations.ts'
import { getReservationById } from '../handlers/reservations/getReservationById.ts'
import { updateReservation } from '../handlers/reservations/updateReservation.ts'


export const reservationsRouter = express.Router()


reservationsRouter.post('/', postNewReservation) //user can book a reservation

reservationsRouter.get('/availability', getReservationAvailability)  //user can see open reservation times



//EMPLOYEE ROUTES -------------------------------------------------------
reservationsRouter.use(requireAuth)

reservationsRouter.get('/', getReservations)  //employee can get all or sorted reservations
reservationsRouter.get('/:id', getReservationById) //employee can get a single reservation
reservationsRouter.patch('/:id', updateReservation) //employee can change/cancel a reservation