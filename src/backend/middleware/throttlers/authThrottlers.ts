import { slowDown } from 'express-slow-down'



const MINUTE = 60 * 1000


export const loginThrottler = slowDown({
    windowMs: 15 * MINUTE,
    delayAfter: 3, 
    delayMs: (used) => {
        return (used - 3) * 500
    },
    maxDelayMs: 3000
})