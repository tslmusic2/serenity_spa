import express from "express";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";


export const adminRouter = express.Router()

adminRouter.use(requireAuth, requireAdmin)


//adminRouter.get('/', getAdminPackages) //gets all packages acitve and inactive


adminRouter.patch('/') //update user

adminRouter.patch('/') //update business hours and spa dates/schedule
