package com.kamalkavin96.backend.aiven.dto.response;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;

import java.time.Instant;
import java.util.Map;

public record AivenErrorResponse(

        int status,
        String errorCode,
        String message,
        String path,
        Instant timestamp,
        Map<String, String> validationErrors
    ) {
        public static AivenErrorResponse from(AivenErrorCode errorCode, String path) {
            return from(errorCode, path, Map.of());
        }

        public static AivenErrorResponse from(AivenErrorCode errorCode, String path, String errMsg) {
            return from(errorCode, path, errMsg, Map.of());
        }

        public static AivenErrorResponse from(
                AivenErrorCode errorCode,
                String path,
                Map<String, String> validationErrors
        ) {
            return new AivenErrorResponse(
                    errorCode.getHttpStatus().value(),
                    errorCode.name(),
                    errorCode.getMessage(),
                    path,
                    Instant.now(),
                    Map.copyOf(validationErrors));
        }

        public static AivenErrorResponse from(
                AivenErrorCode errorCode,
                String path,
                String errMsg,
                Map<String, String> validationErrors
        ) {
            return new AivenErrorResponse(
                    errorCode.getHttpStatus().value(),
                    errorCode.name(),
                    errMsg,
                    path,
                    Instant.now(),
                    Map.copyOf(validationErrors));
        }
}
