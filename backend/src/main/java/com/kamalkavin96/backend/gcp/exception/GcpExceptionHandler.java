package com.kamalkavin96.backend.gcp.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

import java.time.OffsetDateTime;
import java.util.Map;

@RestControllerAdvice(basePackages = "com.kamalkavin96.backend.gcp.controller")
public class GcpExceptionHandler {
    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<Map<String, Object>> handleGoogleApi(RestClientResponseException exception) {
        int upstreamStatus = exception.getStatusCode().value();
        int status =
                switch (upstreamStatus) {
                    case 400 -> 400;
                    case 401, 403 -> 403;
                    case 404 -> 404;
                    case 409 -> 409;
                    case 429 -> 429;
                    default -> 502;
                };
        return ResponseEntity.status(status)
                .body(
                        Map.of(
                                "status",
                                status,
                                "upstreamStatus",
                                upstreamStatus,
                                "message",
                                "Google Cloud API request failed",
                                "timestamp",
                                OffsetDateTime.now()));
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<Map<String, Object>> handleConnection(ResourceAccessException exception) {
        return ResponseEntity.status(503).body(Map.of("status", 503, "message", "Google Cloud API is unavailable"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidRequest(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(Map.of("status", 400, "message", "Invalid GCP request"));
    }

    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    public ResponseEntity<Map<String, Object>> handleConflict(Exception exception) {
        return ResponseEntity.status(409).body(Map.of("status", 409, "message", "GCP resource conflict"));
    }
}
