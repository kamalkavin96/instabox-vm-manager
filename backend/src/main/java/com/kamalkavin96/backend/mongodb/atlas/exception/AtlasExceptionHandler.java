package com.kamalkavin96.backend.mongodb.atlas.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;

import lombok.extern.slf4j.Slf4j;

import org.springframework.core.annotation.Order;

import org.springframework.dao.DataIntegrityViolationException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.http.converter.HttpMessageNotReadableException;

import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Order(0)
@RestControllerAdvice(
        basePackages = "com.kamalkavin96.backend.mongodb.atlas"
)
public class AtlasExceptionHandler {

    // Custom Atlas Exceptions

    @ExceptionHandler(AtlasException.class)
    public ResponseEntity<AtlasErrorResponse> handleAtlasException(

            AtlasException exception,

            HttpServletRequest request

    ) {

        HttpStatus status = exception.getStatus();

        log.warn(
                "Atlas operation failed. code={}, status={}, path={}",
                exception.getErrorCode(),
                status.value(),
                request.getRequestURI()
        );

        AtlasErrorResponse response = AtlasErrorResponse.of(

                status.value(),

                exception.getErrorCode(),

                exception.getMessage(),

                request.getRequestURI()
        );

        return ResponseEntity
                .status(status)
                .body(response);
    }

    // Request Body Validation

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<AtlasErrorResponse> handleValidationException(

            MethodArgumentNotValidException exception,

            HttpServletRequest request

    ) {

        Map<String, String> fieldErrors =
                new LinkedHashMap<>();

        exception.getBindingResult()
                .getFieldErrors()
                .forEach(error -> {

                    String message = error.getDefaultMessage();

                    fieldErrors.putIfAbsent(
                            error.getField(),
                            message != null
                                    ? message
                                    : "Invalid value"
                    );
                });

        AtlasErrorResponse response =
                AtlasErrorResponse.validation(

                        HttpStatus.BAD_REQUEST.value(),

                        "Request validation failed",

                        request.getRequestURI(),

                        fieldErrors
                );

        return ResponseEntity
                .badRequest()
                .body(response);
    }

    // Constraint Validation

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<AtlasErrorResponse> handleConstraintViolation(

            ConstraintViolationException exception,

            HttpServletRequest request

    ) {

        Map<String, String> fieldErrors =
                new LinkedHashMap<>();

        exception.getConstraintViolations()
                .forEach(violation ->

                        fieldErrors.putIfAbsent(

                                violation.getPropertyPath().toString(),

                                violation.getMessage()
                        )
                );

        AtlasErrorResponse response =
                AtlasErrorResponse.validation(

                        HttpStatus.BAD_REQUEST.value(),

                        "Constraint validation failed",

                        request.getRequestURI(),

                        fieldErrors
                );

        return ResponseEntity
                .badRequest()
                .body(response);
    }

    // Invalid Path or Query Parameter

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<AtlasErrorResponse> handleTypeMismatch(

            MethodArgumentTypeMismatchException exception,

            HttpServletRequest request

    ) {

        AtlasErrorResponse response =
                AtlasErrorResponse.of(

                        HttpStatus.BAD_REQUEST.value(),

                        "ATLAS_INVALID_PARAMETER",

                        "Invalid value for parameter: "
                                + exception.getName(),

                        request.getRequestURI()
                );

        return ResponseEntity
                .badRequest()
                .body(response);
    }

    // Invalid JSON Request

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<AtlasErrorResponse> handleInvalidRequestBody(

            HttpMessageNotReadableException exception,

            HttpServletRequest request

    ) {

        AtlasErrorResponse response =
                AtlasErrorResponse.of(

                        HttpStatus.BAD_REQUEST.value(),

                        "ATLAS_INVALID_REQUEST_BODY",

                        "Invalid or malformed request body",

                        request.getRequestURI()
                );

        return ResponseEntity
                .badRequest()
                .body(response);
    }

    // Database Constraint Violation

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<AtlasErrorResponse> handleDataIntegrityViolation(

            DataIntegrityViolationException exception,

            HttpServletRequest request

    ) {

        log.warn(
                "Atlas database constraint violation. path={}",
                request.getRequestURI()
        );

        AtlasErrorResponse response =
                AtlasErrorResponse.of(

                        HttpStatus.CONFLICT.value(),

                        "ATLAS_DATA_CONFLICT",

                        "The operation conflicts with existing data",

                        request.getRequestURI()
                );

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(response);
    }
}