import { z } from 'zod'

const stripeConfigSchema = z.object({
    STRIPE_SECRET_KEY: z.string().regex(/^sk_test_\S+$/),
    STRIPE_WEBHOOK_SECRET: z.string().regex(/^whsec_\S+$/),
    STRIPE_SUCCESS_URL: z.url({ protocol: /^https?$/ }),
    STRIPE_CANCEL_URL: z.url({ protocol: /^https?$/ })
})

export const stripeConfig = stripeConfigSchema.parse(process.env)


