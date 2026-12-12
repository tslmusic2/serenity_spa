import type { Request, Response, NextFunction } from 'express'

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export function createCsrfProtection(trustedOrigin: string) {

    const allowedOrigin = new URL(trustedOrigin).origin

    return function csrfProtection(
        req: Request,
        res: Response,
        next: NextFunction
    ): void {

        if (safeMethods.has(req.method)) {
            next()
            return
        }

        const origin = req.get('Origin')

        if (origin !== allowedOrigin) {
            res.status(403).json({
                message: 'Untrusted request origin'
            })
            return
        }

        const csrfHeader = req.get('X-CSRF-Protection')

        if (csrfHeader !== '1') {
            res.status(403).json({
                message: 'CSRF protection validation failed'
            })
            return
        }

        next()
    }
}