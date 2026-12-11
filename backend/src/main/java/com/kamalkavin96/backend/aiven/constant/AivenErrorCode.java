package com.kamalkavin96.backend.aiven.constant;

import org.springframework.http.HttpStatus;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum AivenErrorCode {

    INVALID_REQUEST(
            HttpStatus.BAD_REQUEST,
            "Invalid request"),

    AUTHENTICATION_REQUIRED(
            HttpStatus.UNAUTHORIZED,
            "Authentication is required"),

    ACCESS_DENIED(
            HttpStatus.FORBIDDEN,
            "Access denied"),

    ACCOUNT_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "Aiven account not found"),

    ORGANIZATION_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "Aiven organization not found"),

    PROJECT_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "Aiven project not found"),

    SERVICE_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "Aiven service not found"),

    TOKEN_NOT_CONFIGURED(
            HttpStatus.CONFLICT,
            "Account API token is not configured"),

    TOKEN_ACCOUNT_MISMATCH(
            HttpStatus.BAD_REQUEST,
            "API token belongs to a different account"),

    ORGANIZATION_ACCESS_DENIED(
            HttpStatus.FORBIDDEN,
            "Account has no registered organization access"),

    NO_AVAILABLE_ACCOUNT(
            HttpStatus.CONFLICT,
            "No configured account available"),

    OPERATION_IN_PROGRESS(
            HttpStatus.CONFLICT,
            "Another Aiven management operation is in progress"),

    DATABASE_CONFLICT(
            HttpStatus.CONFLICT,
            "Database resource conflict"),

    PROVIDER_AUTHENTICATION_FAILED(
            HttpStatus.BAD_GATEWAY,
            "Aiven rejected the configured credentials"),

    PROVIDER_ACCESS_DENIED(
            HttpStatus.BAD_GATEWAY,
            "Aiven denied access to the requested resource"),

    PROVIDER_RATE_LIMITED(
            HttpStatus.SERVICE_UNAVAILABLE,
            "Aiven API rate limit reached"),

    PROVIDER_UNAVAILABLE(
            HttpStatus.SERVICE_UNAVAILABLE,
            "Aiven API is temporarily unavailable"),

    PROVIDER_REQUEST_FAILED(
            HttpStatus.BAD_GATEWAY,
            "Aiven API request failed"),

    INTERNAL_ERROR(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "An unexpected internal error occurred");

    private final HttpStatus httpStatus;

    private final String message;
}