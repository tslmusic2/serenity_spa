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
    checkout_expires_at: z.date(),
    checkout_request_id: z.uuid(),
    checkout_request_hash: z.string(),
    checkout_package_name: z.string().nonempty(),
    checkout_email: z.string()
            .trim()
            .toLowerCase()
            .max(100)
            .pipe(z.email()),
})

export type PendingPaymentDbRow = z.infer<typeof pendingPaymentDbRowSchema>
export type PaymentStatus = z.infer<typeof paymentStatusSchema>



//========== checkout schema======
export const checkoutRequestIdSchema = z.uuid()

export const existingCheckoutPaymentDbRowSchema = pendingPaymentDbRowSchema.extend({
    status: paymentStatusSchema,
    stripe_checkout_session_id: z.string().nullable()
})


export const checkoutSessionReferenceSchema = z.object({
    id: z.string().startsWith('cs_test_'),
    object: z.literal('checkout.session')
})

const metadataIdSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int32().positive())

export const checkoutMetadataSchema = z.object({
    reservationId: metadataIdSchema,
    paymentId: metadataIdSchema,
    checkoutRequestId: checkoutRequestIdSchema
})

export const paidCheckoutSessionSchema = z.object({
    id: z.string().startsWith('cs_test_'),
    livemode: z.literal(false),
    mode: z.literal('payment'),
    status: z.literal('complete'),
    payment_status: z.literal('paid'),
    amount_total: paymentAmountSchema,
    currency: z.literal('usd'),
    payment_intent: z.string().startsWith('pi_'),
    expires_at: z.int().positive(),
    metadata: checkoutMetadataSchema
})

export const checkoutCompletionDbRowSchema =
    existingCheckoutPaymentDbRowSchema.pick({
        id: true,
        reservation_id: true,
        amount_cents: true,
        currency: true,
        status: true,
        checkout_request_id: true,
        stripe_checkout_session_id: true
    }).extend({
        stripe_payment_intent_id: z.string().nullable()
    })