import type { PostContactMessage } from "../../../../zod-schema/contactZodSchema.ts"
import type { SendEmailOptions } from "../../../types/types.ts"


const topicLabels: Record<PostContactMessage['topic'], string> = {
    'general-question': 'General Question',
    'treatments-services': 'Treatments and Services',
    'massages': 'Massages',
    'spa-packages': 'Spa Packages',
    'existing-reservation': 'Existing Reservations',
    'other': 'Other'
}

//email the business reveices from the contact form subbmission
export function contactNotification(
    data: PostContactMessage
): Pick<SendEmailOptions, 'subject' | 'text'> {
    return {
    
        subject: `Customer Inquiry - ${topicLabels[data.topic]}`,

        text: `A Customer has submitted a contact form

    name: ${data.name}
    email: ${data.email}
    phone: ${data.phone}

    topic: ${topicLabels[data.topic]}
    
    message: 
    ${data.message}`
    }
}