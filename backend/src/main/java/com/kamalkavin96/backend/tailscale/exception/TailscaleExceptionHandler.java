package com.kamalkavin96.backend.tailscale.exception;

import java.time.OffsetDateTime;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

@RestControllerAdvice(
    basePackages =
        "com.kamalkavin96.backend.tailscale.controller"
)
public class TailscaleExceptionHandler {

    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<?> handleApiError(
            RestClientResponseException exception) {

        int upstreamStatus =
                exception.getStatusCode().value();

        HttpStatus status = switch (upstreamStatus) {

            case 400 -> HttpStatus.BAD_REQUEST;

            case 401, 403 -> HttpStatus.FORBIDDEN;

            case 404 -> HttpStatus.NOT_FOUND;

            case 409 -> HttpStatus.CONFLICT;

            case 429 -> HttpStatus.TOO_MANY_REQUESTS;

            default -> HttpStatus.BAD_GATEWAY;
        };

        return ResponseEntity.status(status)
                .body(Map.of(
                        "status", status.value(),
                        "upstreamStatus", upstreamStatus,
                        "message",
                        "Tailscale API request failed",
                        "timestamp", OffsetDateTime.now()
                ));
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<?> handleConnectionError(
            ResourceAccessException exception) {

        return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of(
                        "message",
                        "Unable to connect to Tailscale API"
                ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleValidationError(
            IllegalArgumentException exception) {

        return ResponseEntity.badRequest()
                .body(Map.of(
                        "message", exception.getMessage()
                ));
    }

    @ExceptionHandler({
        DataIntegrityViolationException.class,
        OptimisticLockingFailureException.class
    })
    public ResponseEntity<?> handleConflict(
            Exception exception) {

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of(
                        "message",
                        "Duplicate account or concurrent modification"
                ));
    }
}