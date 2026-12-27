import express from "express";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";
import { getAdminPackages } from "../handlers/admin/getAdminPackages.ts";


export const adminRouter = express.Router()

adminRouter.use(requireAuth, requireAdmin)


adminRouter.get('/packages', getAdminPackages) //gets all packages acitve and inactive
//maybe make this /packages/admin so it can go in the packages router consider?????
//***do i need an ADMIN getby id  ???? for updates? */

//adminRouter.post('/users') //update user
//adminRouter.patch('/users/:id') //update user

//adminRouter.patch('/customers/:id') //update a customers info

//adminRouter.patch('/schedule') //update business hours and spa dates/schedule




