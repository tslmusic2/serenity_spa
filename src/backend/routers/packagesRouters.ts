import express from "express";
import { getPackages } from "../handlers/packages/getPackages.ts";
import { getPackageById } from "../handlers/packages/getPackageById.ts";
import { addNewPackage } from "../handlers/packages/addNewPackage.ts";
import { updatePackage } from "../handlers/packages/updatePackage.ts";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";
import { packageModificationLimiter } from "../middleware/limiters/packagesRateLimiters.ts";


export const packagesRouter = express.Router()



// PUBLIC ROUTES
packagesRouter.get('/', getPackages)
packagesRouter.get('/:id', getPackageById)


// AUTHENTICATION AND AUTHORIZATION
packagesRouter.use(requireAuth, requireAdmin)

// RATE LIMITING
packagesRouter.use(packageModificationLimiter)


// ADMIN ROUTES
packagesRouter.post('/', addNewPackage)  //ADMIN route to add new package
packagesRouter.patch('/:id', updatePackage)   //ADMIN route update/deactivate/activate packages
