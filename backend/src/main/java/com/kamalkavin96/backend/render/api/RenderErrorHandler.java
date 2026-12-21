package com.kamalkavin96.backend.render.api;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
@RestControllerAdvice(basePackages="com.kamalkavin96.backend.render")
public class RenderErrorHandler {
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> known(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("success",false,"status",e.getStatusCode().value(),"message",e.getReason()==null?"Render request failed":e.getReason()));
    }
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<?> invalid(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("success",false,"message","Invalid Render request"));
    }
}
