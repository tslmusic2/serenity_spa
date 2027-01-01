import { getDbPackagesSchema, getPackagesResponseSchema } from "../../zod-schema/packagesZodSchema.ts"



const response = await fetch('http://localhost:8000/api/packages')

if (!response.ok) {
    throw new Error('Failed to load packages')
}

const result: unknown = await response.json()

const data = getPackagesResponseSchema.parse(result)

//-------------Reservsation Popup window------
const reservationDialog = document.getElementById('reservation-dialog')
const reservationPackageName = document.getElementById('reservation-package-name')
const reservationPackageDescription = document.getElementById('reservation-package-description')
const closeReservation = document.getElementById('close-reservation')
const reservationForm = document.getElementById('reservation-form')

if (!(reservationDialog instanceof HTMLDialogElement)) {
    throw new Error('Reservation dialog not found')
}

if (!(reservationForm instanceof HTMLFormElement)) {
    throw new Error('Reservation form not found')
}

if (
    !reservationPackageName || 
    !closeReservation ||
    !reservationPackageDescription
) {
    throw new Error('Reservation elements not found')
}
//-------------------------

const appointmentTimesContainer = document.getElementById("appointment-times-container")
const appointmentDate = document.getElementById("appointmentDate")

if (!appointmentTimesContainer) {
    throw new Error('appointmentTimesContainer not found')
}

if (!appointmentDate) {
    throw new Error('appointmentDate not found')
}

//----------packages grid display --------
const packagesGrid = document.getElementById("packages-grid")
const packageCards = document.createDocumentFragment()

if (packagesGrid === null) {
    throw new Error('Couldnt find packages grid')
}


let selectedPackageId: number | null = null
for (const spaPackage of data.packages) {

    // Create the outer package card
    const card = document.createElement('div')
    card.className = 'package-card-grid'

    // Create the image
    const image = document.createElement('img')
    image.src = `../images/${spaPackage.image_filename}`
    image.alt = spaPackage.package_name

    // Create the package information container
    const packageInfo = document.createElement('div')
    packageInfo.className = 'package-info-grid'

    // Create the package name
    const packageName = document.createElement('h3')
    packageName.className = 'package-info-name'
    packageName.textContent = spaPackage.package_name

    // Create the duration
    const duration = document.createElement('p')
    duration.className = 'package-info-duration'
    duration.textContent = `${spaPackage.duration_minutes} minutes`

    // Create the price
    const price = document.createElement('p')
    price.className = 'package-info-price'
    price.textContent = `$${spaPackage.price.toFixed(2)}`

    // Create the booking button
    const bookingButton = document.createElement('button')

    bookingButton.type = 'button'
    bookingButton.className = 'link package-info-link'
    bookingButton.textContent = 'Book'

    //======== Button Listener for popup booking form =====
    bookingButton.addEventListener('click', () => {

        selectedPackageId = spaPackage.id

        reservationPackageName.textContent = spaPackage.package_name
        reservationPackageDescription.textContent = spaPackage.description

        reservationDialog.showModal()
    })
    //------------------------------------------------

    // Assemble the package information
    packageInfo.append(packageName, duration, price, bookingButton)

    // Assemble the complete card
    card.append(image, packageInfo)

    // Add the card to our collection
    packageCards.append(card)
}

// Render all package cards
packagesGrid.replaceChildren(packageCards)



//====Date selection times grid=======
//I need to fetch existing reservations
///Need another for loop here
appointmentDate.addEventListener('click', () => {
    
    
    appointmentTimesContainer.innerHTML = ` 
    <label for="appointmentTime">${reservation_time}</label>
    < input type="radio" id="appointmentTime" name="appointmentTime" value="${reservation_time}" >
`
})

//=====Closes the booking popup window======
closeReservation.addEventListener('click', () => {
    reservationDialog.close()
})

//======resets the booking form=====
reservationDialog.addEventListener('close', () => {
    reservationForm.reset()
    selectedPackageId = null
})
