package com.kamalkavin96.backend.instabox.software;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/instabox/machines/{machineId}/software")
public class SoftwareActionController {
    private final SoftwareActionService service;
    public SoftwareActionController(SoftwareActionService service) { this.service = service; }

    @PostMapping("/{category}/actions")
    public ResponseEntity<SoftwareActionService.Result> execute(@PathVariable String machineId,
            @PathVariable String category, @RequestBody SoftwareActionService.Request request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.execute(machineId, category, request));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handle(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(Map.of("message", e.getReason() == null ? "Software action failed." : e.getReason()));
    }
}
