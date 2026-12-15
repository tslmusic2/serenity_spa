import express from "express";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";
import { getAdminPackages } from "../handlers/admin/getAdminPackages.ts";


export const adminRouter = express.Router()

adminRouter.use(requireAuth, requireAdmin)


adminRouter.get('/packages', getAdminPackages) //gets all packages acitve and inactive
//maybe make this /packages/admin so it can go in the packages router consider?????
//***do i need an ADMIN getby id  ???? for updates? */

//adminRouter.patch('/reservations') //update a reservation   here or in reservations?

//adminRouter.delete('/reservations') //delete a reservation   here or in reservations?

//adminRouter.patch('/user') //update user

//adminRouter.patch('/schedule') //update business hours and spa dates/schedule

//adminRouter.patch('/customers') //update a customers info


