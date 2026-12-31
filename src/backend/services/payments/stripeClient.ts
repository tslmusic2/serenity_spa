import Stripe from 'stripe'
import { stripeConfig } from '../../config/stripeConfig.ts'

export const stripe = new Stripe(stripeConfig.STRIPE_SECRET_KEY)
