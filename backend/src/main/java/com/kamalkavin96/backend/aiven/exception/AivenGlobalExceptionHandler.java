package com.kamalkavin96.backend.aiven.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;

import com.kamalkavin96.backend.aiven.dto.response.AivenErrorResponse;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice(basePackages = "com.kamalkavin96.backend.aiven.controller")
public class AivenGlobalExceptionHandler {

    // =========================================================
    // BUSINESS EXCEPTIONS
    // =========================================================

    @ExceptionHandler(AivenException.class)
    public ResponseEntity<AivenErrorResponse> handleAivenException(
            AivenException exception,
            HttpServletRequest request) {

        return buildResponse(
                exception.getErrorCode(),
                request);
    }

    // =========================================================
    // REQUEST VALIDATION
    // =========================================================

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<AivenErrorResponse> handleValidation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request) {

        Map<String, String> errors = new LinkedHashMap<>();

        exception.getBindingResult()
                .getFieldErrors()
                .forEach(error ->

                errors.putIfAbsent(
                        error.getField(),
                        "Invalid field value"));

        AivenErrorCode errorCode = AivenErrorCode.INVALID_REQUEST;

        return ResponseEntity
                .status(errorCode.getHttpStatus())
                .body(
                        AivenErrorResponse.from(
                                errorCode,
                                request.getRequestURI(),
                                errors));
    }

    // =========================================================
    // INVALID REQUEST
    // =========================================================

    @ExceptionHandler({
            IllegalArgumentException.class,
            HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<AivenErrorResponse> handleInvalidRequest(
            Exception exception,
            HttpServletRequest request) {

        return buildResponse(
                AivenErrorCode.INVALID_REQUEST,
                request);
    }

    // =========================================================
    // PROVIDER HTTP ERRORS
    // =========================================================

    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<AivenErrorResponse> handleProviderResponse(
            RestClientResponseException exception,
            HttpServletRequest request) {

        AivenErrorCode errorCode = switch (exception.getStatusCode().value()) {

            case 401 ->
                AivenErrorCode.PROVIDER_AUTHENTICATION_FAILED;

            case 403 ->
                AivenErrorCode.PROVIDER_ACCESS_DENIED;

            case 429 ->
                AivenErrorCode.PROVIDER_RATE_LIMITED;

            case 502, 503, 504 ->
                AivenErrorCode.PROVIDER_UNAVAILABLE;

            default ->
                AivenErrorCode.PROVIDER_REQUEST_FAILED;
        };

        log.warn(
                "Aiven provider request failed. Status: {}",
                exception.getStatusCode().value());

        return buildResponse(
                errorCode,
                request);
    }

    // =========================================================
    // NETWORK ERRORS
    // =========================================================

    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<AivenErrorResponse> handleNetworkError(
            ResourceAccessException exception,
            HttpServletRequest request) {

        return buildResponse(
                AivenErrorCode.PROVIDER_UNAVAILABLE,
                request);
    }

    // =========================================================
    // OTHER REST CLIENT ERRORS
    // =========================================================

    @ExceptionHandler(RestClientException.class)
    public ResponseEntity<AivenErrorResponse> handleRestClientError(
            RestClientException exception,
            HttpServletRequest request) {

        return buildResponse(
                AivenErrorCode.PROVIDER_REQUEST_FAILED,
                request);
    }

    // =========================================================
    // DATABASE CONFLICT
    // =========================================================

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<AivenErrorResponse> handleDatabaseConflict(
            DataIntegrityViolationException exception,
            HttpServletRequest request) {

        return buildResponse(
                AivenErrorCode.DATABASE_CONFLICT,
                request);
    }

    // =========================================================
    // UNEXPECTED ERRORS
    // =========================================================

    @ExceptionHandler(Exception.class)
    public ResponseEntity<AivenErrorResponse> handleUnexpectedError(
            Exception exception,
            HttpServletRequest request) {

        log.error(
                "Unexpected Aiven error. Type: {}",
                exception.getClass().getSimpleName());

        return buildResponse(
                AivenErrorCode.INTERNAL_ERROR,
                request);
    }

    // =========================================================
    // RESPONSE BUILDER
    // =========================================================

    private ResponseEntity<AivenErrorResponse> buildResponse(
            AivenErrorCode errorCode,
            HttpServletRequest request) {

        return ResponseEntity
                .status(errorCode.getHttpStatus())
                .body(
                        AivenErrorResponse.from(
                                errorCode,
                                request.getRequestURI()));
    }
}