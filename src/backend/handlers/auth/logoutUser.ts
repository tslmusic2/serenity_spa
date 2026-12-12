import type { MessageResponse } from "../../types/types.ts"
import type { Request, Response, NextFunction } from 'express'



export function logoutUser(
    req: Request,
    res: Response<MessageResponse>,
    next: NextFunction
): void {


    req.session.destroy((err) => {
        if (err) {
            next(err)
            return
        }

        res.clearCookie('connect.sid', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        })

        res.status(200).json({ message: 'You are successfully logged out' })
    })
}