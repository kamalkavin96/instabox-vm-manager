import type {
    AtlasErrorResponse,
} from "../types/atlas.common.types";


function isRecord(
    value: unknown,
): value is Record<string, unknown> {

    return typeof value === "object"
        && value !== null;
}


// ==================================================
// GET BACKEND ERROR RESPONSE
// ==================================================

export function getAtlasErrorResponse(
    error: unknown,
): AtlasErrorResponse | null {

    if (!isRecord(error)) {
        return null;
    }

    const data = error.data;

    if (!isRecord(data)) {
        return null;
    }

    if (
        typeof data.success !== "boolean"
        || typeof data.status !== "number"
        || typeof data.errorCode !== "string"
        || typeof data.message !== "string"
        || typeof data.path !== "string"
        || typeof data.timestamp !== "string"
    ) {

        return null;
    }

    const fieldErrors: Record<string, string> = {};

    if (isRecord(data.fieldErrors)) {

        for (const [key, value] of Object.entries(
            data.fieldErrors
        )) {

            if (typeof value === "string") {

                fieldErrors[key] = value;
            }
        }
    }

    return {

        success: data.success,

        status: data.status,

        errorCode: data.errorCode,

        message: data.message,

        path: data.path,

        timestamp: data.timestamp,

        fieldErrors:
            Object.keys(fieldErrors).length > 0
                ? fieldErrors
                : null,

    };
}


// ==================================================
// GET SAFE ERROR MESSAGE
// ==================================================

export function getAtlasErrorMessage(

    error: unknown,

    fallback = "Unable to complete Atlas operation.",

): string {

    const response = getAtlasErrorResponse(error);

    if (response) {

        return response.message;
    }

    if (isRecord(error)) {

        switch (error.status) {

            case "FETCH_ERROR":

                return "Unable to connect to the backend.";

            case "TIMEOUT_ERROR":

                return "The request timed out.";

            case "PARSING_ERROR":

                return "The backend returned an invalid response.";

            case 401:

                return "Authentication is required.";

            case 403:

                return "You do not have permission for this operation.";

            case 404:

                return "The requested resource was not found.";

            case 409:

                return "Another operation is already in progress.";

            case 429:

                return "Too many requests. Please retry shortly.";

            case 503:

                return "The service is temporarily unavailable.";

            default:

                return fallback;
        }
    }

    return fallback;
}


// ==================================================
// GET FORM VALIDATION ERRORS
// ==================================================

export function getAtlasFieldErrors(
    error: unknown,
): Record<string, string> {

    return getAtlasErrorResponse(error)
        ?.fieldErrors ?? {};
}


// ==================================================
// GET ERROR CODE
// ==================================================

export function getAtlasErrorCode(
    error: unknown,
): string | null {

    return getAtlasErrorResponse(error)
        ?.errorCode ?? null;
}