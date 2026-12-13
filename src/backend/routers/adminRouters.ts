import express from "express";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";
import { getAdminPackages } from "../handlers/admin/getAdminPackages.ts";


export const adminRouter = express.Router()

adminRouter.use(requireAuth, requireAdmin)


adminRouter.get('/packages', getAdminPackages) //gets all packages acitve and inactive
//***do i need an ADMIN getby id  ???? for updates? */

adminRouter.patch('/') //update user

adminRouter.patch('/') //update business hours and spa dates/schedule



