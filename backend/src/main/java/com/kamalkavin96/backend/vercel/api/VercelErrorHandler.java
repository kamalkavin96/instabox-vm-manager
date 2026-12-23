package com.kamalkavin96.backend.vercel.api;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.Map;

@RestControllerAdvice(basePackages="com.kamalkavin96.backend.vercel")
public class VercelErrorHandler {
    @ExceptionHandler(VercelProblem.class)
    ResponseEntity<?> handle(VercelProblem e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", e.getReason()));
    }
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<?> invalid() {
        return ResponseEntity.badRequest().body(Map.of("message","Invalid request"));
    }
}
