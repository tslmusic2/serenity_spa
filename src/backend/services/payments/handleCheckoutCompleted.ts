import { pool } from '../../data/database.ts'
import { stripe } from './stripeClient.ts'
import {
    checkoutSessionReferenceSchema,
    paidCheckoutSessionSchema,
    checkoutCompletionDbRowSchema
} from '../../../zod-schema/paymentZodSchema.ts'

export async function handleCheckoutCompleted(
    eventObject: unknown
): Promise<void> {

    const { id } = checkoutSessionReferenceSchema.parse(eventObject)

    const session = await stripe.checkout.sessions.retrieve(id)

    // Ignore unrelated Checkout Sessions, including CLI test fixtures.
    if (
        !session.metadata ||
        !['reservationId', 'paymentId', 'checkoutRequestId'].some(
            key => Object.hasOwn(session.metadata!, key)
        )
    ) {
        return
    }

    const checkout = paidCheckoutSessionSchema.parse(session)

    const { metadata } = checkout

    const client = await pool.connect()
    let destroyClient = false

    try {

        await client.query('BEGIN')

        const paymentResult = await client.query(`
            SELECT
                id,
                reservation_id,
                amount_cents,
                currency,
                status,
                checkout_request_id,
                stripe_checkout_session_id,
                stripe_payment_intent_id
            FROM payments
            WHERE checkout_request_id = $1
            FOR UPDATE;
        `, [metadata.checkoutRequestId])

        if (paymentResult.rowCount !== 1) {
            throw new Error('handleCheckoutCompleted: Payment not found')
        }

        const payment = checkoutCompletionDbRowSchema.parse(
            paymentResult.rows[0]
        )

        // Verify that Stripe's information matches our database.
        if (
            payment.id !== metadata.paymentId ||
            payment.reservation_id !== metadata.reservationId ||
            payment.amount_cents !== checkout.amount_total ||
            payment.currency !== checkout.currency ||
            (
                payment.stripe_checkout_session_id !== null &&
                payment.stripe_checkout_session_id !== checkout.id
            ) ||
            (
                payment.stripe_payment_intent_id !== null &&
                payment.stripe_payment_intent_id !== checkout.payment_intent
            )
        ) {
            throw new Error('handleCheckoutCompleted: Payment data mismatch')
        }

        // Prevent processing a successful payment more than once.
        const alreadyProcessed = [
            'paid',
            'refund_pending',
            'refunded',
            'refund_failed'
        ].includes(payment.status)

        if (alreadyProcessed) {

            if (
                payment.stripe_checkout_session_id !== checkout.id ||
                payment.stripe_payment_intent_id !== checkout.payment_intent
            ) {
                throw new Error('handleCheckoutCompleted: Processed payment data mismatch')
            }

            await client.query('COMMIT')
            return
        }

        if (payment.status !== 'pending') {
            throw new Error('handleCheckoutCompleted: Unexpected payment status')
        }

        const reservationUpdate = await client.query(`
            UPDATE reservations
            SET status = 'confirmed'
            WHERE id = $1
                AND status = 'pending'
                AND booking_price * 100 = $2;
        `, [payment.reservation_id, payment.amount_cents])

        if (reservationUpdate.rowCount !== 1) {
            throw new Error('handleCheckoutCompleted: Reservation update failed')
        }

        const paymentUpdate = await client.query(`
            UPDATE payments
            SET status = 'paid',
                stripe_checkout_session_id = $2,
                stripe_payment_intent_id = $3,
                checkout_expires_at = $4,
                paid_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
                AND status = 'pending';
        `, [
            payment.id,
            checkout.id,
            checkout.payment_intent,
            new Date(checkout.expires_at * 1000)
        ])

        if (paymentUpdate.rowCount !== 1) {
            throw new Error('handleCheckoutCompleted: Payment update failed')
        }

        await client.query('COMMIT')

    } catch (error) {

        try {
            await client.query('ROLLBACK')
        } catch (rollbackError) {
            destroyClient = true
            console.error('handleCheckoutCompleted: Rollback failed', rollbackError)
        }

        throw error

    } finally {
        client.release(destroyClient)
    }
}