package com.kamalkavin96.backend.instabox.ports.cleanup;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/machines/ports/cleanup")
public class PortCleanupController {
    public record ScanRequest(String machineId, String portId) {}
    public record RemoveRequest(String machineId, String portId, String reviewToken, boolean confirmed) {}

    private final PortCleanupService service;
    public PortCleanupController(PortCleanupService service) { this.service = service; }

    @PostMapping("/scan")
    public ResponseEntity<PortCleanupResult> scan(@RequestBody ScanRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.scan(request.machineId(), request.portId()));
    }

    @PostMapping("/remove")
    public ResponseEntity<PortCleanupResult> remove(@RequestBody RemoveRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.remove(request.machineId(), request.portId(), request.reviewToken(), request.confirmed()));
    }
}
