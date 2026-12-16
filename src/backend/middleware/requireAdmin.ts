import type { Request, Response, NextFunction } from "express"
import type { MessageResponse } from "../types/types.ts"
import type { AuthLocals } from "../../zod-schema/reservationsZodSchema.ts"

export function requireAdmin(
    _req:Request, 
    res: Response<MessageResponse, AuthLocals>, 
    next:NextFunction):void {

    if (!res.locals.user) {
        res.status(401).json({message: 'Please Login'})
        return
    }

    if (res.locals.user.role !== 'admin') {
        res.status(403).json({message: 'Admin Access Required'})
        return
    }

    next()
}