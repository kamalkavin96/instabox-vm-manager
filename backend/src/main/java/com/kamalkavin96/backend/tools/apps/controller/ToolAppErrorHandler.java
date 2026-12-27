package com.kamalkavin96.backend.tools.apps.controller;

import com.kamalkavin96.backend.tools.useful.controller.UsefulAppController;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestControllerAdvice(assignableTypes={ToolAppController.class, UsefulAppController.class})
public class ToolAppErrorHandler {
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String,Object>> problem(ResponseStatusException e){
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("status",e.getStatusCode().value(),"message",e.getReason()==null?"Request failed.":e.getReason()));
    }
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String,Object>> invalid(IllegalArgumentException e){
        return ResponseEntity.badRequest().body(Map.of("status",400,"message",e.getMessage()==null?"Invalid app details.":e.getMessage()));
    }
    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<Map<String,Object>> database(){
        return ResponseEntity.status(503).body(Map.of("status",503,"message","App catalog database operation failed. Check the backend configuration and retry."));
    }
}
