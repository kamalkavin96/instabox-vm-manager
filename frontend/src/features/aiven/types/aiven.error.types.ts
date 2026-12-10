import type {
    AivenTimestamp,
} from "./aiven.common.types";


// Actual AivenExceptionHandler response contract

export interface AivenBackendErrorResponse {

    provider: string;

    status: number;

    errorCode: string;

    message: string;

    timestamp: AivenTimestamp;

}


// Spring Boot ProblemDetail response

export interface AivenProblemDetail {

    type?: string;

    title?: string;

    status?: number;

    detail?: string;

    instance?: string;

    errorCode?: string;

    errors?: unknown;

    fieldErrors?: unknown;

}


// Standard Spring Boot error response

export interface AivenSpringErrorResponse {

    timestamp?: string;

    status?: number;

    error?: string;

    message?: string;

    path?: string;

    errors?: unknown;

}


// Normalized frontend error categories

export type AivenErrorCategory =

    | "VALIDATION"

    | "AUTHENTICATION"

    | "AUTHORIZATION"

    | "NOT_FOUND"

    | "CONFLICT"

    | "RATE_LIMIT"

    | "NETWORK"

    | "TIMEOUT"

    | "SERVER"

    | "PARSING"

    | "CANCELLED"

    | "UNKNOWN";


// Normalized validation error

export interface AivenFieldError {

    field: string;

    message: string;

}


// Normalized error used by UI components

export interface AivenNormalizedError {

    category: AivenErrorCategory;

    title: string;

    message: string;

    status: number | null;

    errorCode: string | null;

    fieldErrors: AivenFieldError[];

    retryable: boolean;

    timestamp: AivenTimestamp | null;

}