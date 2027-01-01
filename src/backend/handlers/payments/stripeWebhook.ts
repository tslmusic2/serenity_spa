import type { Request, Response } from 'express'
import type Stripe from 'stripe'
import type { MessageResponse } from '../../types/types.ts'
import { stripe } from '../../services/payments/stripeClient.ts'
import { stripeConfig } from '../../config/stripeConfig.ts'


export function stripeWebhook(
    req: Request,
    res: Response<MessageResponse>
): void {

    const signature = req.get('Stripe-Signature')

    if (!signature || !Buffer.isBuffer(req.body)) {
        res.status(400).json({
            message: 'Invalid webhook request'
        })
        return
    }

    let event: Stripe.Event

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            stripeConfig.STRIPE_WEBHOOK_SECRET
        )

    } catch (error) {
        console.error(
            'stripeWebhook: Signature verification failed',
            error instanceof Error ? error.name : 'Unknown error'
        )

        res.status(400).json({
            message: 'Invalid webhook signature'
        })
        return
    }

    if (event.livemode) {
        res.status(400).json({
            message: 'Live payment events are not supported'
        })
        return
    }

    switch (event.type) {

        case 'checkout.session.completed':
        case 'checkout.session.expired':

            console.log('Verified Stripe event:', event.type, event.id)

            // Payment processing will be implemented next.
            res.status(503).json({
                message: 'Webhook processing not yet implemented'
            })
            return

        default:
            res.status(200).json({
                message: 'Event ignored'
            })
            return
    }
}