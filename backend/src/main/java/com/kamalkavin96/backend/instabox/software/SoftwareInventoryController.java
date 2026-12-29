package com.kamalkavin96.backend.instabox.software;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/instabox/machines/{machineId}/software")
public class SoftwareInventoryController {
    private final SoftwareInventoryService service;

    public SoftwareInventoryController(SoftwareInventoryService service) {
        this.service = service;
    }

    @GetMapping("/{category}")
    public ResponseEntity<SoftwareInventoryResponse> inventory(@PathVariable String machineId,
                                                               @PathVariable String category) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.inventory(machineId, category));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handle(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(Map.of("message", error.getReason() == null
                        ? "Software inventory unavailable." : error.getReason()));
    }
}
