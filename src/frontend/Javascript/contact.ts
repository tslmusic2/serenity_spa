import { contactResponseSchema, postContactMessageSchema } from "../../zod-schema/contactZodSchema.ts"





//=========Contact form submission ===========================
const contactForm = document.getElementById("contact-form")
const responseContainer = document.getElementById("contact-form-response")

if (!(contactForm instanceof HTMLFormElement)) {
    throw new Error('Contact form element not found')
}

if (!responseContainer) {
    throw new Error('ResponseContainer element not found')
}


contactForm.addEventListener('submit', async (e) => {
    e.preventDefault()

    const newForm = new FormData(contactForm)
    const newFormObj = Object.fromEntries(newForm)

    const parsedForm = postContactMessageSchema.safeParse(newFormObj)

    try {
        const response = await fetch('http://localhost:8000/api/contact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-Protection': '1'
            },

            body: JSON.stringify(parsedForm.data)
        })

        const data: unknown = await response.json()

        const { message } = contactResponseSchema.parse(data)

        responseContainer.textContent = message 
    
        if (response.ok) {
            contactForm.reset()
        }
    

    } catch (error) {
        console.error('Contact form submission error:', error)

        responseContainer.textContent =
            'Unable to confirm your submission. Please try again later.'
    }
})