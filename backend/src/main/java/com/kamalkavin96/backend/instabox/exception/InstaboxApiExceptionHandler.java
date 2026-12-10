package com.kamalkavin96.backend.instabox.exception;

import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@RequiredArgsConstructor
@RestControllerAdvice(basePackages = "com.kamalkavin96.backend.instabox")
public class InstaboxApiExceptionHandler {

    private final ObjectMapper objectMapper;

    /**
     * Handles errors returned by external REST APIs.
     */
    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<?> handleApiException(
            RestClientResponseException exception) {

        int status = exception.getStatusCode().value();

        log.warn(
                "Instabox API request failed: status={}",
                status);

        String responseBody = exception.getResponseBodyAsString();

        try {

            JsonNode response = objectMapper.readTree(responseBody);

            if (response == null || !response.isObject()) {
                return buildFallbackResponse(status);
            }

            JsonNode error = response.path("error");

            String errorCode = error.path("code").asText("unknown_error");

            log.warn(
                    "Instabox API error: status={}, code={}",
                    status,
                    errorCode);

            HttpHeaders headers = new HttpHeaders();

            headers.setContentType(MediaType.APPLICATION_JSON);

            headers.setCacheControl("no-store");

            JsonNode retryAfter = error.path("retryAfterSeconds");

            if (retryAfter.isIntegralNumber()
                    && retryAfter.asLong() >= 0) {

                headers.set(
                        HttpHeaders.RETRY_AFTER,
                        String.valueOf(retryAfter.asLong()));
            }

            return ResponseEntity
                    .status(status)
                    .headers(headers)
                    .body(response);

        } catch (Exception parsingException) {

            log.warn(
                    "Unable to parse Instabox error response: status={}",
                    status);

            return buildFallbackResponse(status);
        }
    }

    /**
     * Handles network and connection failures.
     */
    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<?> handleResourceAccessException(
            ResourceAccessException exception) {

        log.warn(
                "Unable to access Instabox API: exceptionType={}",
                exception.getClass().getSimpleName());

        return ResponseEntity
                .status(HttpStatus.BAD_GATEWAY)
                .body(Map.of(
                        "error", Map.of(
                                "code", "instabox_unavailable",
                                "message", "Unable to connect to Instabox API",
                                "retryable", true)));
    }

    /**
     * Builds a fallback response for invalid error bodies.
     */
    private ResponseEntity<?> buildFallbackResponse(int status) {

        return ResponseEntity
                .status(status)
                .body(Map.of(
                        "error", Map.of(
                                "code", "instabox_api_error",
                                "message", "Instabox API request failed",
                                "retryable", status == 429 || status >= 500)));
    }
}