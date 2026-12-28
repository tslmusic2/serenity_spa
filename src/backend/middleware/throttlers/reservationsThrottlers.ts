import { slowDown } from "express-slow-down";

const MINUTES = 60 * 1000

const AVAILABILITY_DELAY_AFTER = 30

export const reservationAvailabilityThrottler = slowDown({
    windowMs: MINUTES,
    delayAfter: AVAILABILITY_DELAY_AFTER,
    delayMs: (used) => 
        (used - AVAILABILITY_DELAY_AFTER) * 100,
    maxDelayMs: 1000
})