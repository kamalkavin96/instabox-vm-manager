package com.kamalkavin96.backend.instabox.docker.controller;

import com.kamalkavin96.backend.instabox.docker.service.DockerManagementService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/instabox/machines/{machineId}/docker/management")
public class DockerManagementController {
    private final DockerManagementService service;

    @PostMapping("/{kind}/{action}")
    public ResponseEntity<DockerManagementService.Result> execute(
            @PathVariable String machineId, @PathVariable String kind, @PathVariable String action,
            @RequestBody DockerManagementService.Request request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.execute(machineId, kind, action, request));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> error(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(Map.of("message", error.getReason() == null ? "Docker operation failed" : error.getReason()));
    }
}
