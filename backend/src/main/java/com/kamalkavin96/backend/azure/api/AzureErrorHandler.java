package com.kamalkavin96.backend.azure.api;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import java.util.Map;
@RestControllerAdvice(assignableTypes=AzureController.class)
public class AzureErrorHandler {
    @ExceptionHandler(ResponseStatusException.class) ResponseEntity<?> problem(ResponseStatusException ex){return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message",ex.getReason()==null?"Azure operation failed.":ex.getReason(),"status",ex.getStatusCode().value()));}
    @ExceptionHandler(DataIntegrityViolationException.class) ResponseEntity<?> conflict(){return ResponseEntity.status(409).body(Map.of("message","Azure inventory conflict; refresh and check duplicate account credentials."));}
    @ExceptionHandler(IllegalArgumentException.class) ResponseEntity<?> invalid(){return ResponseEntity.badRequest().body(Map.of("message","Invalid Azure request or configuration."));}
    @ExceptionHandler(RuntimeException.class) ResponseEntity<?> unknown(){return ResponseEntity.status(502).body(Map.of("message","Azure operation could not complete. Check provider permissions and backend configuration. If this was a write, synchronize before retrying."));}
}
