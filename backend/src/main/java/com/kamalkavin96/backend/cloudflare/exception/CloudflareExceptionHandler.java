package com.kamalkavin96.backend.cloudflare.exception;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice(
        basePackages = "com.kamalkavin96.backend.cloudflare.controller"
)
public class CloudflareExceptionHandler {

    @ExceptionHandler(CloudflareApiException.class)
    public ResponseEntity<Map<String, Object>>
            handleCloudflareApiException(

                    CloudflareApiException exception

            ) {

        int upstreamStatus = exception.getStatusCode();

        HttpStatus status = switch (upstreamStatus) {

            case 400 -> HttpStatus.BAD_REQUEST;

            case 401, 403 -> HttpStatus.FORBIDDEN;

            case 404 -> HttpStatus.NOT_FOUND;

            case 409 -> HttpStatus.CONFLICT;

            case 429 -> HttpStatus.TOO_MANY_REQUESTS;

            default -> HttpStatus.BAD_GATEWAY;
        };

        String message = switch (upstreamStatus) {

            case 400 -> "Invalid Cloudflare API request";

            case 401 -> "Invalid or expired Cloudflare API token";

            case 403 -> "Insufficient Cloudflare API permissions";

            case 404 -> "Cloudflare resource not found";

            case 409 -> "Cloudflare resource conflict";

            case 429 -> "Cloudflare API rate limit exceeded";

            default -> "Cloudflare API request failed";
        };

        log.warn(
                "Cloudflare API request failed. Upstream status: {}",
                upstreamStatus
        );

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put(
                "timestamp",
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        response.put("status", status.value());

        response.put("upstreamStatus", upstreamStatus);

        response.put("error", status.getReasonPhrase());

        response.put("message", message);

        return ResponseEntity

                .status(status)

                .body(response);
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<Map<String, Object>>
            handleResourceAccessException(

                    ResourceAccessException exception

            ) {

        return ResponseEntity

                .status(HttpStatus.BAD_GATEWAY)

                .body(Map.of(

                        "timestamp",
                        OffsetDateTime.now(ZoneOffset.UTC),

                        "status",
                        502,

                        "error",
                        "Bad Gateway",

                        "message",
                        "Unable to connect to Cloudflare API"
                ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>>
            handleDataIntegrityViolation(

                    DataIntegrityViolationException exception

            ) {

        return ResponseEntity

                .status(HttpStatus.CONFLICT)

                .body(Map.of(

                        "timestamp",
                        OffsetDateTime.now(ZoneOffset.UTC),

                        "status",
                        409,

                        "error",
                        "Conflict",

                        "message",
                        "Cloudflare resource violates a database constraint"
                ));
    }
}