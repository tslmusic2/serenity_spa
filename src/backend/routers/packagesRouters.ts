import express from "express";
import { getPackages } from "../handlers/packages/getPackages.ts";
import { getPackageById } from "../handlers/packages/getPackageById.ts";
import { addNewPackage } from "../handlers/packages/addNewPackage.ts";
import { updatePackage } from "../handlers/packages/updatePackage.ts";
import { deletePackage } from "../handlers/packages/deletePackage.ts";
import { requireAuth } from "../middleware/requireAuth.ts";
import { requireAdmin } from "../middleware/requireAdmin.ts";


export const packagesRouter = express.Router()




// PUBLIC ROUTES
packagesRouter.get('/', getPackages)
packagesRouter.get('/:id', getPackageById)

// AUTHENTICATION AND AUTHORIZATION
packagesRouter.use(requireAuth, requireAdmin)


// ADMIN ROUTES
packagesRouter.post('/', addNewPackage)  //ADMIN route to add a new package
packagesRouter.patch('/:id', updatePackage)   //ADMIN route to update a package
packagesRouter.delete('/:id', deletePackage) //archive??