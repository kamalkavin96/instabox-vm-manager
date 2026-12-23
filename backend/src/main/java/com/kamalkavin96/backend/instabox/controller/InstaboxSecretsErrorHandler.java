package com.kamalkavin96.backend.instabox.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/** Never send raw parser exceptions or upstream response bodies back to the browser. */
@RestControllerAdvice(assignableTypes=InstaboxSecretsController.class)
public class InstaboxSecretsErrorHandler {
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String,String>> known(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(Map.of("message",error.getReason()==null?"Secrets request failed":error.getReason()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String,String>> unreadable() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).cacheControl(CacheControl.noStore())
                .body(Map.of("message","Invalid JSON request"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String,String>> unexpected() {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).cacheControl(CacheControl.noStore())
                .body(Map.of("message","Secrets operation failed. Check configuration and refresh metadata."));
    }
}
