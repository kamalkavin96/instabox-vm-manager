package com.kamalkavin96.backend.aws.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import software.amazon.awssdk.awscore.exception.AwsServiceException;
import software.amazon.awssdk.core.exception.SdkClientException;

import java.util.Map;

@RestControllerAdvice(basePackages = "com.kamalkavin96.backend.aws.controller")
public class AwsExceptionHandler {
    @ExceptionHandler(AwsServiceException.class)
    public ResponseEntity<Map<String, Object>> handleAwsException(AwsServiceException exception) {
        String errorCode = exception.awsErrorDetails() == null ? "AWS_ERROR" : exception.awsErrorDetails().errorCode();
        if (errorCode == null) {
            errorCode = "AWS_ERROR";
        }
        int status =
                switch (exception.statusCode()) {
                    case 400 -> 400;
                    case 401, 403 -> 403;
                    case 404 -> 404;
                    case 409 -> 409;
                    case 429 -> 429;
                    default -> 502;
                };
        String message =
                switch (errorCode) {
                    case "ExpiredToken", "ExpiredTokenException" -> "AWS temporary credentials have expired";
                    case "InvalidClientTokenId", "UnrecognizedClientException", "InvalidAccessKeyId" ->
                            "AWS credentials are invalid";
                    case "AccessDenied", "AccessDeniedException", "UnauthorizedOperation" ->
                            "AWS permissions are insufficient";
                    case "SignatureDoesNotMatch" -> "AWS request signature is invalid";
                    default -> "AWS rejected the request";
                };
        return ResponseEntity.status(status)
                .body(
                        Map.of(
                                "status", status,
                                "provider", "AWS",
                                "errorCode", errorCode,
                                "message", message));
    }

    @ExceptionHandler(SdkClientException.class)
    public ResponseEntity<Map<String, Object>> handleClientException(SdkClientException exception) {
        return ResponseEntity.status(502)
                .body(
                        Map.of(
                                "status",
                                502,
                                "provider",
                                "AWS",
                                "message",
                                "Unable to communicate with AWS or resolve credentials"));
    }

    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    public ResponseEntity<Map<String, Object>> handleConflict(Exception exception) {
        return ResponseEntity.status(409)
                .body(Map.of("status", 409, "message", "AWS account already exists or was modified concurrently"));
    }
}
