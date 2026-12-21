import express from 'express'
import { postNewReservation } from '../handlers/reservations/postNewReservation.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireAdmin } from '../middleware/requireAdmin.ts'
import { getReservationAvailability } from '../handlers/reservations/getAvailability.ts'


export const reservationsRouter = express.Router()


reservationsRouter.post('/', postNewReservation) //user can book a reservation
//----do i need a separate one for an employee to add a reservation ex: via phone??


reservationsRouter.get('/availability', getReservationAvailability)  //user can see open reservation times




//EMPLOYEE ROUTES
reservationsRouter.use(requireAuth)

//reservationsRouter.get('/', getReservations)  //admin can get all reservations


//reservationsRouter.get('/:id') //admin can get a single reservation
//reservationsRouter.patch('/:id') //admin can change a reservation  ALSO cancel