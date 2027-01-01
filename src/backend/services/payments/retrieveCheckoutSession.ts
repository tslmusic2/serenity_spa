import { stripe } from './stripeClient.ts'
import type { PendingPaymentDbRow } from '../../../zod-schema/paymentZodSchema.ts'
import type { CreateCheckoutSessionResult } from './createCheckoutSession.ts'

export type RetrieveCheckoutSessionResult =
    | {
        status: 'open'
        checkout: CreateCheckoutSessionResult
    }
    | {
        status: 'complete' | 'expired'
    }

export async function retrieveCheckoutSession(
    sessionId: string,
    payment: PendingPaymentDbRow
): Promise<RetrieveCheckoutSessionResult> {

    const session = await stripe.checkout.sessions.retrieve(sessionId)

    if (
        session.livemode ||
        session.amount_total !== payment.amount_cents ||
        session.currency !== payment.currency ||
        session.metadata?.paymentId !== String(payment.id) ||
        session.metadata?.reservationId !== String(payment.reservation_id)
    ) {
        throw new Error('Invalid Stripe Checkout Session')
    }

    if (session.status === 'complete') {
        return {
            status: 'complete'
        }
    }

    if (session.status === 'expired') {
        return {
            status: 'expired'
        }
    }

    if (
        session.status !== 'open' ||
        session.payment_status !== 'unpaid' ||
        !session.url
    ) {
        throw new Error('Invalid Stripe Checkout Session state')
    }

    

    return {
        status: 'open',
        checkout: {
            sessionId: session.id,
            checkoutUrl: session.url,
            expiresAt: new Date(session.expires_at * 1000)
        }
    }
}