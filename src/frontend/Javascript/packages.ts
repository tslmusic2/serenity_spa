import { getDbPackagesSchema, getPackagesResponseSchema } from "../../zod-schema/packagesZodSchema.ts"



const response = await fetch('http://localhost:8000/api/packages')

if (!response.ok) {
    throw new Error('Failed to load packages')
}

const result: unknown = await response.json()

const data = getPackagesResponseSchema.parse(result)

//data =   [{packageInfo: value, packageInfo: value}, {}]


const packagesGrid = document.getElementById("packages-grid")

const packageCards = document.createDocumentFragment()

if (packagesGrid === null) {
    throw new Error('Couldnt find packages grid')
}

for (const spaPackage of data.packages) {

    // Create the outer package card
    const card = document.createElement('div')
    card.className = 'package-card-grid'

    // Create the image
    const image = document.createElement('img')
    image.src = '../images/hot-stone-massage.webp'
    image.alt = ''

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

    // Create the booking link
    const bookingLink = document.createElement('a')
    bookingLink.className = 'link package-info-link'
    bookingLink.textContent = 'Book'
    bookingLink.href = `./reservation.html?packageId=${spaPackage.id}`

    // Assemble the package information
    packageInfo.append(packageName, duration, price, bookingLink)

    // Assemble the complete card
    card.append(image, packageInfo)

    // Add the card to our collection
    packageCards.append(card)
}

// Render all package cards
packagesGrid.replaceChildren(packageCards)
