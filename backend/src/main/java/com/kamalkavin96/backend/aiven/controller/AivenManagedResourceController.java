package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.dto.request.AivenResourceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.request.AivenResourceDeleteRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenManagedResourceResponse;
import com.kamalkavin96.backend.aiven.service.AivenManagedResourceService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven/services/{id}/resources/{kind}")
@Tag(name = "Aiven Managed Resources")
public class AivenManagedResourceController {
    private final AivenManagedResourceService service;

    @GetMapping
    public ResponseEntity<List<AivenManagedResourceResponse>> list(@PathVariable UUID id, @PathVariable String kind) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(id, kind));
    }

    @PostMapping
    public ResponseEntity<Map<String, String>> create(@PathVariable UUID id, @PathVariable String kind,
                                                       @RequestBody AivenResourceCreateRequest request) {
        service.create(id, kind, request);
        return accepted();
    }

    @PostMapping("/delete")
    public ResponseEntity<Map<String, String>> delete(@PathVariable UUID id, @PathVariable String kind,
                                                       @RequestBody AivenResourceDeleteRequest request) {
        service.delete(id, kind, request);
        return accepted();
    }

    private ResponseEntity<Map<String, String>> accepted() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("status", "ACCEPTED"));
    }
}
