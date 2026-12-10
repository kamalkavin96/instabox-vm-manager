package com.kamalkavin96.backend.aiven.exception;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@RestControllerAdvice(
        basePackages = "com.kamalkavin96.backend.aiven.controller"
)
@RequiredArgsConstructor
public class AivenExceptionHandler {

    private final ObjectMapper objectMapper;

    @ExceptionHandler(AivenApiException.class)
    public ResponseEntity<ErrorResponse> handleAivenException(
            AivenApiException exception) {

        return buildResponse(
                exception.getStatus(),
                exception.getErrorCode(),
                exception.getMessage()
        );
    }

    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<ErrorResponse> handleRestClientException(
            RestClientResponseException exception) {

        int upstreamStatus = exception.getStatusCode().value();

        int status = upstreamStatus >= 500
                ? 502
                : upstreamStatus;

        String errorCode = "aiven_api_error";

        try {

            AivenMessageResponse response =
                    objectMapper.readValue(
                            exception.getResponseBodyAsString(),
                            AivenMessageResponse.class
                    );

            if (response != null &&
                    response.errors() != null &&
                    !response.errors().isEmpty()) {

                AivenErrorDto error = response.errors().getFirst();

                if (error != null &&
                        error.errorCode() != null &&
                        error.errorCode().matches("[a-zA-Z0-9_-]{1,100}")) {

                    errorCode = error.errorCode();
                }
            }

        } catch (Exception ignored) {
            // Use the safe fallback error response.
        }

        return buildResponse(
                status,
                errorCode,
                getSafeMessage(upstreamStatus)
        );
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<ErrorResponse> handleConnectionException(
            ResourceAccessException exception) {

        return buildResponse(
                502,
                "aiven_connection_error",
                "Unable to communicate with Aiven"
        );
    }

    private ResponseEntity<ErrorResponse> buildResponse(
            int status,
            String errorCode,
            String message) {

        return ResponseEntity.status(status)
                .body(new ErrorResponse(
                        "AIVEN",
                        status,
                        errorCode,
                        message,
                        Instant.now()
                ));
    }

    private String getSafeMessage(int status) {

        return switch (status) {

            case 400 -> "Invalid Aiven request";

            case 401 -> "Aiven authentication failed";

            case 403 -> "Aiven access denied";

            case 404 -> "Aiven resource not found";

            case 409 -> "Aiven resource conflict";

            case 429 -> "Aiven API rate limit exceeded";

            default -> "Aiven API request failed";
        };
    }

    public record ErrorResponse(

            String provider,

            int status,

            String errorCode,

            String message,

            Instant timestamp

    ) {
    }
}