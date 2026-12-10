import { pool } from "../../data/database.ts"
import type { Request, Response } from 'express'


export async function addNewPackage(req: Request, res: Response): Promise<void> {

        //----------------------------------------------------------//
    if (!ADMIN_API_KEY || req.headers['x-admin-key'] !== ADMIN_API_KEY) {
        return sendJson(res, 403, { message: 'Admin access required' })
    }
    //----------------------------------------------------------//


    let parsedReqBody
    try {

    
        parsedReqBody = await getReqBody(req)

        if (parsedReqBody === null || typeof parsedReqBody !== 'object' || Array.isArray(parsedReqBody)) {
            return sendJson(res, 400, {message: 'Request must be a valid JSON object'})
        }

    } catch(err) {

        if(err instanceof SyntaxError) {
            return sendJson(res, 400, {message: 'Request body must contain valid JSON'})
        }

            throw err
    }


    const requiredFields = ['package_name', 'duration_minutes', 'description', 'price']
    const allowedFields = ['package_name', 'duration_minutes', 'description', 'price', 'max_daily_bookings']
    

    const parsedReqKeysArr = Object.keys(parsedReqBody)
    for (const field of requiredFields) {
        const hasReqField = parsedReqKeysArr.includes(field)

        if (!hasReqField) {
            return sendJson(res, 400, {message: `${field} is a required field`})
        }

    }

    for (const field of parsedReqKeysArr) {
        const allowedField = allowedFields.includes(field)

        if (!allowedField) {
            return sendJson(res, 400, {message: `${field} is not an allowed field`})
        }
    }

    //package_name, 
    if(
        parsedReqBody.package_name === null || 
        typeof parsedReqBody.package_name !== 'string' ||
        parsedReqBody.package_name.trim().length === 0
    ) {
        return sendJson(res, 400, {message: 'package_name must be a non empty string'})
    }

    // duration_minutes, 
    if (
        parsedReqBody.duration_minutes === null ||
        !Number.isInteger(parsedReqBody.duration_minutes) ||
        parsedReqBody.duration_minutes < 1 ||
        parsedReqBody.duration_minutes > 600
    ) {
        return sendJson(res, 400, {message: 'duration_minutes must be an integer between 1 and 600'})
    }


    //description, 
    if(
        parsedReqBody.description === null || 
        typeof parsedReqBody.description !== 'string' ||
        parsedReqBody.description.trim().length === 0
    ) {
        return sendJson(res, 400, {message: 'description must be a non empty string'})
    }
    
    //price, 
    if (
        parsedReqBody.price === null ||
        !Number.isFinite(parsedReqBody.price) ||
        parsedReqBody.price < 0 ||
        parsedReqBody.price > 99999999.99
    ) {
        return sendJson(res, 400, {message: 'price must be a number between 0 and 99999999.99'})
    }
    
    //max_daily_bookings,
    const hasOwnMaxBookings = Object.hasOwn(parsedReqBody, 'max_daily_bookings')
    if(hasOwnMaxBookings) {
        if (
        parsedReqBody.max_daily_bookings !== null &&
        (!Number.isInteger(parsedReqBody.max_daily_bookings) ||
        parsedReqBody.max_daily_bookings < 1 ||
        parsedReqBody.max_daily_bookings > 2147483647)
        ) {
            return sendJson(res, 400, {message: 'max_daily_bookings must be a number between 1 and 2147483647 or null'})
        }
    }


    const placeholders = parsedReqKeysArr.map((field, index) => `$${index + 1}`).join(', ')
console.log(placeholders)
    const values = Object.values(parsedReqBody)
console.log(values)

    const result = await pool.query(`
        INSERT INTO packages(
            ${parsedReqKeysArr}
        ) VALUES (
            ${placeholders}
        )
        RETURNING *;
        `, values)

    
        return sendJson(res, 201, {message: 'Package successfully created', package: result.rows})
}