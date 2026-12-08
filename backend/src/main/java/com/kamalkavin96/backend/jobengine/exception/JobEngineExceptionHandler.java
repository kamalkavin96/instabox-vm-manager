package com.kamalkavin96.backend.jobengine.exception;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.kamalkavin96.backend.jobengine.controller.JobHandlerController;
import com.kamalkavin96.backend.jobengine.controller.JobSubmissionController;
import com.kamalkavin96.backend.jobengine.controller.JobQueryController;
import com.kamalkavin96.backend.jobengine.controller.JobMonitoringController;
import com.kamalkavin96.backend.jobengine.controller.JobManagementController;
import com.kamalkavin96.backend.jobengine.controller.JobProcessorController;
import com.kamalkavin96.backend.jobengine.controller.JobConfigurationController;
import com.kamalkavin96.backend.jobengine.controller.JobSseController;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice(assignableTypes = {

        JobHandlerController.class,

        JobSubmissionController.class,

        JobQueryController.class,

        JobMonitoringController.class,

        JobManagementController.class,

        JobProcessorController.class,

        JobConfigurationController.class,

        JobSseController.class

})
public class JobEngineExceptionHandler {

    // =====================================================
    // NOT FOUND
    // =====================================================

    @ExceptionHandler({
            JobNotFoundException.class,
            JobHandlerNotFoundException.class
    })
    public ResponseEntity<Map<String, Object>> handleNotFound(
            JobEngineException exception) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                exception);
    }

    // =====================================================
    // CONFLICT
    // =====================================================

    @ExceptionHandler(JobConflictException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(
            JobConflictException exception) {

        return buildResponse(
                HttpStatus.CONFLICT,
                exception);
    }

    // =====================================================
    // JOB ENGINE EXCEPTIONS
    // =====================================================

    @ExceptionHandler(JobEngineException.class)
    public ResponseEntity<Map<String, Object>> handleJobEngineException(
            JobEngineException exception) {

        String errorCode = exception.getErrorCode();

        if (errorCode == null) {

            errorCode = "JOB_ENGINE_ERROR";
        }

        HttpStatus status = switch (errorCode) {

            // =============================================
            // 404 NOT FOUND
            // =============================================

            case "JOB_NOT_FOUND",
                    "JOB_STEP_NOT_FOUND",
                    "JOB_HANDLER_NOT_FOUND",
                    "PROVIDER_NOT_FOUND"

                    -> HttpStatus.NOT_FOUND;

            // =============================================
            // 409 CONFLICT
            // =============================================

            case "JOB_CONFLICT",
                    "RESOURCE_LOCKED",
                    "INVALID_JOB_STATE_TRANSITION",
                    "JOB_ACTION_CONFLICT",
                    "INVALID_PAUSED_STATE",
                    "UNSAFE_JOB_CANCELLATION",
                    "JOB_STEP_NOT_RETRYABLE",
                    "JOB_RECOVERY_REQUIRED",
                    "MANUAL_RECOVERY_REQUIRED",
                    "INVALID_RECOVERY_STATE",
                    "RESOURCE_LOCK_OWNERSHIP_LOST",
                    "INVALID_PROCESSOR_STATE",
                    "PROCESSOR_SHUTTING_DOWN",
                    "PROVIDER_DISABLED"

                    -> HttpStatus.CONFLICT;

            // =============================================
            // 429 TOO MANY REQUESTS
            // =============================================

            case "SSE_CONNECTION_LIMIT_REACHED",
                    "SSE_CLIENT_CONNECTION_LIMIT_REACHED"

                    -> HttpStatus.TOO_MANY_REQUESTS;

            // =============================================
            // 503 SERVICE UNAVAILABLE
            // =============================================

            case "JOB_ENGINE_DISABLED",
                    "DATABASE_UNAVAILABLE",
                    "PROCESSOR_NOT_REGISTERED",
                    "PROCESSOR_NOT_READY",
                    "KAFKA_LISTENER_UNAVAILABLE",
                    "KAFKA_RECONFIGURATION_INTERRUPTED",
                    "KAFKA_RECONFIGURATION_FAILED",
                    "CONFIGURATION_APPLY_FAILED",
                    "SSE_UNAVAILABLE"

                    -> HttpStatus.SERVICE_UNAVAILABLE;

            // =============================================
            // 400 BAD REQUEST
            // =============================================

            case "INVALID_PAGE",
                    "INVALID_PAGE_SIZE",
                    "INVALID_SORT_FIELD",
                    "INVALID_SORT_DIRECTION",
                    "INVALID_DATE_RANGE",
                    "INVALID_AFTER_ID",
                    "INVALID_LOG_PAGINATION",
                    "INVALID_QUEUE_STATUS",
                    "INVALID_JOB_PRIORITY",
                    "INVALID_CONCURRENCY",
                    "INVALID_CONFIGURATION_VALUE",
                    "INVALID_SUBMISSION",
                    "JOB_CREATOR_REQUIRED",
                    "INVALID_IDEMPOTENCY_KEY",
                    "INVALID_RESOURCE_LOCK_KEY",
                    "RESOURCE_LOCK_REQUIRED",
                    "PROVIDER_NOT_CONFIGURED",
                    "PROVIDER_MISMATCH",
                    "UNSUPPORTED_EXECUTION_TYPE"

                    -> HttpStatus.BAD_REQUEST;

            default -> HttpStatus.BAD_REQUEST;
        };

        return buildResponse(status, exception);
    }

    // =====================================================
    // DATABASE TRANSACTION FAILURE
    // =====================================================

    @ExceptionHandler(CannotCreateTransactionException.class)
    public ResponseEntity<Map<String, Object>> handleDatabaseUnavailable(
            CannotCreateTransactionException exception) {

        log.error(
                "Unable to create job engine database transaction",
                exception);

        return ResponseEntity

                .status(HttpStatus.SERVICE_UNAVAILABLE)

                .header(HttpHeaders.RETRY_AFTER, "5")

                .body(createResponse(

                        HttpStatus.SERVICE_UNAVAILABLE,

                        "DATABASE_UNAVAILABLE",

                        "Database is temporarily unavailable. "
                                + "Please retry later."));
    }

    // =====================================================
    // RESPONSE BUILDER
    // =====================================================

    private ResponseEntity<Map<String, Object>> buildResponse(
            HttpStatus status,
            JobEngineException exception) {

        return ResponseEntity

                .status(status)

                .body(createResponse(

                        status,

                        exception.getErrorCode(),

                        exception.getMessage()));
    }

    // =====================================================
    // ERROR RESPONSE
    // =====================================================

    private Map<String, Object> createResponse(
            HttpStatus status,
            String errorCode,
            String message) {

        return Map.of(

                "status",
                status.value(),

                "errorCode",
                errorCode == null
                        ? "JOB_ENGINE_ERROR"
                        : errorCode,

                "message",
                message == null
                        ? "Job engine error"
                        : message,

                "timestamp",
                Instant.now().toString());
    }
}