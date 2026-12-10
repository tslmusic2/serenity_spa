import express from "express";
import { getPackages } from "../handlers/packages/getpackages.ts";
import { getPackageById } from "../handlers/packages/getPackageById.ts";
import { addNewPackage } from "../handlers/packages/addNewPackage.ts";
import { updatePackage } from "../handlers/packages/updatePackage.ts";
import { deletePackage } from "../handlers/packages/deletePackage.ts";


export const packagesRouter = express.Router()


packagesRouter.get('/', getPackages)
packagesRouter.get('/:id', getPackageById)
packagesRouter.post('/', addNewPackage)  //ADMIN route to add a new package
packagesRouter.patch('/:id', updatePackage)   //ADMIN route to update a package
packagesRouter.delete('/:id', deletePackage) //archive??