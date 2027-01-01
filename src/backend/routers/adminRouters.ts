import express from "express";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";
import { getAdminPackages } from "../handlers/admin/getAdminPackages.ts";
import { updateUser } from "../handlers/admin/updateUser.ts";
import { updateCustomer } from "../handlers/admin/updateCustomer.ts";


export const adminRouter = express.Router()

adminRouter.use(requireAuth, requireAdmin)


adminRouter.get('/packages', getAdminPackages) //gets all packages active and inactive
//maybe make this /packages/admin so it can go in the packages router consider?????
//***do i need an ADMIN getby id  ???? for updates? */


// **This exists in auth** can you have 2 routes for 1 handler?***********
//adminRouter.post('/users') //add new user

//************this ones ALMOST done */   same thing as below
//adminRouter.patch('/users/:id', updateUser) //update user
//************this ones ALMOST done */
//adminRouter.patch('/customers/:id', updateCustomer) //update a customers info

//create a table for this info??????
//adminRouter.patch('/schedule') //update business hours and spa dates/schedule




