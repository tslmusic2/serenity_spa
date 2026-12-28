import type { Request, Response } from "express";
import type { IssuesErrorResponse, MessageResponse} from "../../types/types.ts";
import { postContactMessageSchema } from "../../../zod-schema/contactZodSchema.ts";
import { confirmationEmail } from "../../services/email/templates/contactConfirmation.ts";
import { sendEmail } from "../../services/email/emailService.ts";
import { contactNotification } from "../../services/email/templates/contactNotification.ts";
import { emailConfig } from '../../config/emailConfig.ts'


export async function postContactMessage(
    req: Request, 
    res: Response<MessageResponse | IssuesErrorResponse>
): Promise<void> {

    const parsedContactMessage = postContactMessageSchema.safeParse(req.body)

    if (!parsedContactMessage.success) {
        res.status(400).json({
            message: 'Invalid contact form data',
            issues: parsedContactMessage.error.issues
        })
        return
    }



    //email the business reveices from the contact form subbmission
    try {
        await sendEmail({
            to: emailConfig.CONTACT_EMAIL,
            ...contactNotification(parsedContactMessage.data),
            replyTo: parsedContactMessage.data.email
        })

    } catch (error) {
        console.error(
            'postContactMessage: Failed to send contact notification',
            error instanceof Error ? error.name : 'Unknown error'
        )

        res.status(502).json({
            message: 'Your form failed to submit. Please try again.'
        })
        return
    }



    //Email the customer will receive on successful contact form submission
    try {
        await sendEmail({
            to: parsedContactMessage.data.email,
            ...confirmationEmail,
            replyTo: emailConfig.CONTACT_EMAIL
        })

    } catch (error) {
        console.error(
            'postContactMessage: Failed to send confirmation email',
            error instanceof Error ? error.name : 'Unknown error'
        )

        res.status(200).json({
            message: 'Your form was submitted successfully, but there was an error sending the confirmation email.'
        })
        return
    }
    

    res.status(200).json({message: 'Your form was submitted successfully.  We will get back to you as soon as possible.  Thank you'})

}