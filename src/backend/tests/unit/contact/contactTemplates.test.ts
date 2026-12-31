import { describe, test, expect } from '@jest/globals'
import { contactNotification } from '../../../services/email/templates/contactNotification.ts'
import type { PostContactMessage } from '../../../../zod-schema/contactZodSchema.ts'
import { confirmationEmail } from '../../../services/email/templates/contactConfirmation.ts'


describe('contactNotification', () => {

    const contactData: PostContactMessage = {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone: '+506 1234-5678',
        topic: 'spa-packages',
        message: 'Do you offer gift certificates?'
    }

    test('Includes the readable topic in the email subject', () => {

        const result = contactNotification(contactData)

        expect(result.subject).toContain('Spa Packages')
    })


    test('Verifies the email text contains all 5 submited fields', () => { 
        const result = contactNotification(contactData)

        expect(result.text).toContain(contactData.name)
        expect(result.text).toContain(contactData.email)
        expect(result.text).toContain(contactData.phone)
        expect(result.text).toContain('Spa Packages')
        expect(result.text).toContain(contactData.message)

    })

    const topicValues: {
        value: PostContactMessage['topic']
        expected: string
    }[] = [
            { value: 'general-question', expected: 'General Question' },
            { value: 'treatments-services', expected: 'Treatments and Services' },
            { value: 'massages', expected: 'Massages' },
            { value: 'spa-packages', expected: 'Spa Packages' },
            { value: 'existing-reservation', expected: 'Existing Reservation' },
            { value: 'other', expected: 'Other' }
        ]

    test.each(topicValues)(
        'Converts $value to its human-readable label',
        ({ value, expected }) => {

            const result = contactNotification({
                ...contactData,
                topic: value
            })

            expect(result.subject).toContain(expected)
            expect(result.text).toContain(expected)
        }
    )
})


//=================== contactConfirmation ===============================

describe('contactConfirmation', () => {

    test('displays the correct subject', () => {
      expect(confirmationEmail.subject).toContain('Serenity Spa Inquiry Received')
    })

    test('Confirms the customers message was received', () => {
        expect(confirmationEmail.text).toContain('We have received your message')
    })

    test('Includes the Serenity Spa team signature', () => {
        expect(confirmationEmail.text).toContain('The Serenity Spa Team')
    })

})


//===========================================