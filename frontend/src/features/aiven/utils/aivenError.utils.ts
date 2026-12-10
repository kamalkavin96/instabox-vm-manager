import type {

    AivenErrorCategory,

    AivenFieldError,

    AivenNormalizedError,

} from "../types/aiven.error.types";


// Internal error presentation configuration

interface ErrorPresentation {

    category: AivenErrorCategory;

    title: string;

    message: string;

    retryable: boolean;

}


// HTTP status-specific error messages

const HTTP_ERROR_PRESENTATIONS:
    Partial<Record<number, ErrorPresentation>> = {

    400: {
        category: "VALIDATION",
        title: "Invalid Request",
        message: "Please verify the provided information.",
        retryable: false,
    },

    401: {
        category: "AUTHENTICATION",
        title: "Authentication Failed",
        message: "Please verify your authentication or API credential.",
        retryable: false,
    },

    403: {
        category: "AUTHORIZATION",
        title: "Access Denied",
        message: "You do not have permission to perform this operation.",
        retryable: false,
    },

    404: {
        category: "NOT_FOUND",
        title: "Resource Not Found",
        message: "The requested resource could not be found.",
        retryable: false,
    },

    408: {
        category: "TIMEOUT",
        title: "Request Timeout",
        message: "The request took too long to complete.",
        retryable: true,
    },

    409: {
        category: "CONFLICT",
        title: "Resource Conflict",
        message: "The operation conflicts with the current resource state.",
        retryable: false,
    },

    422: {
        category: "VALIDATION",
        title: "Validation Failed",
        message: "Please correct the provided information.",
        retryable: false,
    },

    429: {
        category: "RATE_LIMIT",
        title: "Rate Limit Exceeded",
        message: "Too many requests. Please wait before trying again.",
        retryable: true,
    },

    500: {
        category: "SERVER",
        title: "Server Error",
        message: "The backend encountered an unexpected error.",
        retryable: true,
    },

    502: {
        category: "SERVER",
        title: "Upstream Service Error",
        message: "The backend could not complete the upstream request.",
        retryable: true,
    },

    503: {
        category: "SERVER",
        title: "Service Unavailable",
        message: "The service is temporarily unavailable.",
        retryable: true,
    },

    504: {
        category: "TIMEOUT",
        title: "Gateway Timeout",
        message: "The upstream service did not respond in time.",
        retryable: true,
    },

};


// RTK Query transport error presentations

const TRANSPORT_ERROR_PRESENTATIONS:
    Partial<Record<string, ErrorPresentation>> = {

    FETCH_ERROR: {
        category: "NETWORK",
        title: "Connection Failed",
        message: "Unable to connect to the backend. Check your connection.",
        retryable: true,
    },

    TIMEOUT_ERROR: {
        category: "TIMEOUT",
        title: "Request Timeout",
        message: "The backend did not respond within the expected time.",
        retryable: true,
    },

    PARSING_ERROR: {
        category: "PARSING",
        title: "Invalid Server Response",
        message: "The backend returned an unexpected response format.",
        retryable: false,
    },

    CUSTOM_ERROR: {
        category: "UNKNOWN",
        title: "Request Failed",
        message: "The request could not be completed.",
        retryable: false,
    },

};


const UNKNOWN_ERROR: ErrorPresentation = {

    category: "UNKNOWN",

    title: "Unexpected Error",

    message: "An unexpected error occurred. Please try again.",

    retryable: false,

};


const CANCELLED_ERROR: ErrorPresentation = {

    category: "CANCELLED",

    title: "Request Cancelled",

    message: "The request was cancelled.",

    retryable: false,

};


// Check whether an unknown value is an object

function isRecord(
    value: unknown
): value is Record<string, unknown> {

    return typeof value === "object"
        && value !== null
        && !Array.isArray(value);

}


// Read a non-empty string safely

function readString(
    value: unknown
): string | null {

    if (typeof value !== "string") {

        return null;

    }

    const normalized = value.trim();

    return normalized.length > 0
        ? normalized
        : null;

}


// Read a valid HTTP status

function readStatus(
    value: unknown
): number | null {

    if (
        typeof value !== "number"
        || !Number.isInteger(value)
        || value < 100
        || value > 599
    ) {

        return null;

    }

    return value;

}


// Accept only safe error-code identifiers

function readErrorCode(
    value: unknown
): string | null {

    const code = readString(value);

    if (!code) {

        return null;

    }

    return /^[a-zA-Z0-9_-]{1,100}$/.test(code)
        ? code
        : null;

}


// Read a valid timestamp

function readTimestamp(
    value: unknown
): string | null {

    const timestamp = readString(value);

    if (!timestamp) {

        return null;

    }

    return Number.isNaN(Date.parse(timestamp))
        ? null
        : timestamp;

}


// Read validation field names without retaining rejected values

function readFieldName(
    value: unknown
): string | null {

    const field = readString(value);

    if (!field) {

        return null;

    }

    return /^[a-zA-Z0-9_.[\]-]{1,150}$/.test(field)
        ? field
        : null;

}


// Extract supported validation error structures

function extractFieldErrors(
    payload: Record<string, unknown> | null
): AivenFieldError[] {

    if (!payload) {

        return [];

    }

    const result: AivenFieldError[] = [];

    const candidates = [

        payload.fieldErrors,

        payload.errors,

    ];

    for (const candidate of candidates) {

        if (Array.isArray(candidate)) {

            for (const item of candidate) {

                if (!isRecord(item)) {

                    continue;

                }

                const field = readFieldName(item.field);

                if (!field) {

                    continue;

                }

                result.push({

                    field,

                    message: "Please verify this field.",

                });

            }

        } else if (isRecord(candidate)) {

            for (const key of Object.keys(candidate)) {

                const field = readFieldName(key);

                if (!field) {

                    continue;

                }

                result.push({

                    field,

                    message: "Please verify this field.",

                });

            }

        }

    }

    // Remove duplicate field errors

    return Array.from(

        new Map(

            result.map((item) => [

                item.field,

                item,

            ])

        ).values()

    ).slice(0, 50);

}


// Resolve HTTP error presentation

function resolveHttpPresentation(
    status: number
): ErrorPresentation {

    const presentation =
        HTTP_ERROR_PRESENTATIONS[status];

    if (presentation) {

        return presentation;

    }

    if (status >= 500) {

        return {

            category: "SERVER",

            title: "Server Error",

            message: "The server could not complete the request.",

            retryable: false,

        };

    }

    if (status >= 400) {

        return {

            category: "UNKNOWN",

            title: "Request Failed",

            message: "The request could not be completed.",

            retryable: false,

        };

    }

    return UNKNOWN_ERROR;

}


// Construct normalized error

function createNormalizedError(

    presentation: ErrorPresentation,

    status: number | null = null,

    payload: Record<string, unknown> | null = null,

): AivenNormalizedError {

    return {

        category: presentation.category,

        title: presentation.title,

        message: presentation.message,

        status,

        errorCode: readErrorCode(
            payload?.errorCode
        ),

        fieldErrors:
            presentation.category === "VALIDATION"
                ? extractFieldErrors(payload)
                : [],

        retryable: presentation.retryable,

        timestamp: readTimestamp(
            payload?.timestamp
        ),

    };

}


// Main error normalization function

export function normalizeAivenError(
    error: unknown
): AivenNormalizedError {

    if (!isRecord(error)) {

        return createNormalizedError(
            UNKNOWN_ERROR
        );

    }

    // Aborted RTK Query request

    if (error.name === "AbortError") {

        return createNormalizedError(
            CANCELLED_ERROR
        );

    }

    // RTK Query response payload

    const payload = isRecord(error.data)

        ? error.data

        : null;


    // HTTP error returned by fetchBaseQuery

    const httpStatus = readStatus(error.status);

    if (httpStatus !== null) {

        return createNormalizedError(

            resolveHttpPresentation(httpStatus),

            httpStatus,

            payload ?? error,

        );

    }


    // RTK Query transport-level errors

    if (typeof error.status === "string") {

        const presentation =
            TRANSPORT_ERROR_PRESENTATIONS[error.status];

        if (presentation) {

            return createNormalizedError(

                presentation,

                readStatus(error.originalStatus),

                payload,

            );

        }

    }


    // Wrapped backend error response

    const payloadStatus = readStatus(
        payload?.status
    );

    if (payloadStatus !== null) {

        return createNormalizedError(

            resolveHttpPresentation(payloadStatus),

            payloadStatus,

            payload,

        );

    }


    // Unknown JavaScript or serialized error

    return createNormalizedError(
        UNKNOWN_ERROR
    );

}


// Get a user-friendly error message

export function getAivenErrorMessage(
    error: unknown
): string {

    return normalizeAivenError(error).message;

}


// Check if retrying a read request may be useful

export function isAivenRetryableError(
    error: unknown
): boolean {

    return normalizeAivenError(error).retryable;

}


// Check whether a request was cancelled

export function isAivenCancelledError(
    error: unknown
): boolean {

    return normalizeAivenError(error).category
        === "CANCELLED";

}


// Get normalized validation errors

export function getAivenFieldErrors(
    error: unknown
): AivenFieldError[] {

    return normalizeAivenError(error).fieldErrors;

}


// Get HTTP status

export function getAivenErrorStatus(
    error: unknown
): number | null {

    return normalizeAivenError(error).status;

}