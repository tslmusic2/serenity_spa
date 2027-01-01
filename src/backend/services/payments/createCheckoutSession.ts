import { stripe } from './stripeClient.ts'
import { stripeConfig } from '../../config/stripeConfig.ts'
import type { PendingPaymentDbRow } from '../../../zod-schema/paymentZodSchema.ts'


export type CreateCheckoutSessionOptions = {
    payment: PendingPaymentDbRow
    packageName: string
    email: string
}

export type CreateCheckoutSessionResult = {
    sessionId: string
    checkoutUrl: string
    expiresAt: Date
}





export async function createCheckoutSession({
    payment,
    packageName,
    email
}: CreateCheckoutSessionOptions): Promise<CreateCheckoutSessionResult> {

    const metadata = {
        reservationId: String(payment.reservation_id),
        paymentId: String(payment.id),
        checkoutRequestId: payment.checkout_request_id
    }

    const checkoutSession = await stripe.checkout.sessions.create({
        mode: 'payment',

        allowed_payment_method_types: ['card'],

        customer_email: email,

        adaptive_pricing: {
            enabled: false
        },

        line_items: [
            {
                price_data: {
                    currency: payment.currency,
                    unit_amount: payment.amount_cents,
                    product_data: {
                        name: packageName
                    }
                },
                quantity: 1
            }
        ],

        metadata,

        payment_intent_data: {
            metadata
        },

        expires_at: Math.floor(
            payment.checkout_expires_at.getTime() / 1000
        ),

        success_url: stripeConfig.STRIPE_SUCCESS_URL,
        cancel_url: stripeConfig.STRIPE_CANCEL_URL

    }, {
        idempotencyKey: `reservation-checkout-${payment.checkout_request_id}`
    })

    if (
        !checkoutSession.url ||
        checkoutSession.livemode ||
        checkoutSession.amount_total !== payment.amount_cents ||
        checkoutSession.currency !== payment.currency
    ) {
        throw new Error('Invalid Stripe Checkout Session')
    }

    return {
        sessionId: checkoutSession.id,
        checkoutUrl: checkoutSession.url,
        expiresAt: new Date(checkoutSession.expires_at * 1000)
    }
}