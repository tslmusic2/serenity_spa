import { z } from 'zod'

export const paymentAmountSchema = z.int32()
    .min(50)
    .max(99999999)

export const paymentStatusSchema = z.enum([
    'pending',
    'paid',
    'expired',
    'checkout_failed',
    'refund_pending',
    'refunded',
    'refund_failed'
])

export const pendingPaymentDbRowSchema = z.object({
    id: z.int32().positive(),
    reservation_id: z.int32().positive(),
    amount_cents: paymentAmountSchema,
    currency: z.literal('usd'),
    status: z.literal('pending'),
    checkout_expires_at: z.date()
})

export type PendingPaymentDbRow = z.infer<typeof pendingPaymentDbRowSchema>
export type PaymentStatus = z.infer<typeof paymentStatusSchema>


