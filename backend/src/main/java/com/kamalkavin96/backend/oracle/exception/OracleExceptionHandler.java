package com.kamalkavin96.backend.oracle.exception;

import com.oracle.bmc.model.BmcException;

import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice(
        basePackages =
                "com.kamalkavin96.backend.oracle.controller"
)
public class OracleExceptionHandler {

    @ExceptionHandler(BmcException.class)
    public ResponseEntity<Map<String, Object>> handleOracleException(
            BmcException exception
    ) {

        int oracleStatus =
                exception.getStatusCode();

        HttpStatus status = switch (oracleStatus) {

            case 400 -> HttpStatus.BAD_REQUEST;

            case 401, 403 -> HttpStatus.FORBIDDEN;

            case 404 -> HttpStatus.NOT_FOUND;

            case 409 -> HttpStatus.CONFLICT;

            case 429 -> HttpStatus.TOO_MANY_REQUESTS;

            default -> HttpStatus.BAD_GATEWAY;
        };

        String message = switch (oracleStatus) {

            case 400 ->
                    "Oracle rejected the request";

            case 401 ->
                    "Oracle authentication failed";

            case 403 ->
                    "Insufficient Oracle IAM permissions";

            case 404 ->
                    "Oracle resource not found or access denied";

            case 409 ->
                    "Oracle resource conflict";

            case 429 ->
                    "Oracle API rate limit exceeded";

            default ->
                    "Oracle Cloud API request failed";
        };

        log.warn(

                "OCI request failed: status={}, code={}, requestId={}",

                oracleStatus,

                exception.getServiceCode(),

                exception.getOpcRequestId()

        );

        Map<String, Object> body =
                new LinkedHashMap<>();

        body.put("status", status.value());

        body.put("message", message);

        body.put(
                "oracleStatus",
                oracleStatus
        );

        body.put(
                "oracleErrorCode",
                exception.getServiceCode()
        );

        body.put(
                "oracleRequestId",
                exception.getOpcRequestId()
        );

        body.put(
                "timestamp",
                OffsetDateTime.now().toString()
        );

        return ResponseEntity.status(status)
                .body(body);
    }

    @ExceptionHandler(
            DataIntegrityViolationException.class
    )
    public ResponseEntity<Map<String, Object>> handleDataConflict(
            DataIntegrityViolationException exception
    ) {

        return ResponseEntity

                .status(HttpStatus.CONFLICT)

                .body(Map.of(

                        "status", 409,

                        "message",
                        "Oracle resource already exists or violates a database constraint"

                ));
    }

    @ExceptionHandler(
            OptimisticLockingFailureException.class
    )
    public ResponseEntity<Map<String, Object>> handleOptimisticLock(
            OptimisticLockingFailureException exception
    ) {

        return ResponseEntity

                .status(HttpStatus.CONFLICT)

                .body(Map.of(

                        "status", 409,

                        "message",
                        "Oracle resource was modified by another request. Please retry."

                ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidRequest(
            IllegalArgumentException exception
    ) {

        return ResponseEntity

                .badRequest()

                .body(Map.of(

                        "status", 400,

                        "message",
                        "Invalid Oracle configuration or request"

                ));
    }
}