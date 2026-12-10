import type { ObjectValidation } from "../types/types.ts"



export function isValidJsonObject(data: unknown): ObjectValidation {


    if (typeof data !== 'object' ||
        data === null ||
        Array.isArray(data)
    ) {
        return ({valid: false, message: 'Request must be a valid json object'})
    }

    return {valid: true, data: data}
}