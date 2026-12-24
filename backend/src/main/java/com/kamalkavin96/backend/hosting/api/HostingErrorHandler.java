package com.kamalkavin96.backend.hosting.api;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import java.util.Map;

@RestControllerAdvice(assignableTypes=HostingController.class)
public class HostingErrorHandler {
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> provider(ResponseStatusException ex){return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message",ex.getReason()==null?"Provider operation failed.":ex.getReason(),"status",ex.getStatusCode().value()));}
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<?> conflict(){return ResponseEntity.status(409).body(Map.of("message","Duplicate or conflicting inventory entry. Refresh before retrying."));}
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<?> invalid(){return ResponseEntity.badRequest().body(Map.of("message","Invalid request or provider configuration."));}
    @ExceptionHandler(RuntimeException.class)
    ResponseEntity<?> unknown(){return ResponseEntity.status(502).body(Map.of("message","Operation could not be completed. Check backend configuration and provider permissions. If this was a write, sync before retrying."));}
}
