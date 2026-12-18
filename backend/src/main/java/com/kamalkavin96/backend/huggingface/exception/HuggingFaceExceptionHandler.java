package com.kamalkavin96.backend.huggingface.exception;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice(basePackages = "com.kamalkavin96.backend.huggingface.controller")
public class HuggingFaceExceptionHandler {
    @ExceptionHandler(HuggingFaceApiException.class)
    public ResponseEntity<Map<String, Object>> handleApiException(HuggingFaceApiException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(
                        Map.of(
                                "status", exception.getStatusCode(),
                                "provider", "huggingface",
                                "message", exception.getMessage()));
    }
    @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatus(org.springframework.web.server.ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode()).body(Map.of(
                "status", exception.getStatusCode().value(), "provider", "huggingface",
                "message", java.util.Objects.requireNonNullElse(exception.getReason(), "Request failed")));
    }
}
