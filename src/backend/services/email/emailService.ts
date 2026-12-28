import nodemailer from 'nodemailer'
import { emailConfig } from '../../config/emailConfig.ts'
import type { SendEmailOptions } from '../../types/types.ts'


const transporter = nodemailer.createTransport({
    host: emailConfig.SMTP_HOST,
    port: emailConfig.SMTP_PORT,
    secure: emailConfig.SMTP_SECURE,
    requireTLS: !emailConfig.SMTP_SECURE,

    auth: {
        user: emailConfig.SMTP_USER,
        pass: emailConfig.SMTP_PASS
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,

    disableFileAccess: true,
    disableUrlAccess: true
})


export async function sendEmail({
    to,
    subject,
    text,
    replyTo
}: SendEmailOptions): Promise<void> {

    await transporter.sendMail({
        from: {
            name: 'Serenity Spa',
            address: emailConfig.EMAIL_FROM
        },
        to,
        subject,
        text,
        ...(replyTo !== undefined ? { replyTo } : {})
    })
}