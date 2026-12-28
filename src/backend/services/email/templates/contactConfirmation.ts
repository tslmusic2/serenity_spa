import type { SendEmailOptions } from "../../../types/types.ts"


//Email the customer will receive on successful contact form submission
export const confirmationEmail: Pick<SendEmailOptions, 'subject' | 'text'> = {
    subject: 'Serenity Spa Inquiry Received',
    text: `Thank you for contacting Serenity Spa.

We have received your message and will get back to you as soon as possible.

We appreciate your interest and look forward to speaking with you.

Kind regards,
The Serenity Spa Team`

}