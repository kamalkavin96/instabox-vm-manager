package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.dto.response.AivenLiveMetricsResponse;
import com.kamalkavin96.backend.aiven.service.AivenLiveMetricsService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven/services/{id}/metrics")
@Tag(name = "Aiven Live Metrics")
public class AivenLiveMetricsController {
    private final AivenLiveMetricsService service;

    @GetMapping
    public ResponseEntity<AivenLiveMetricsResponse> read(
            @PathVariable UUID id, @RequestParam(defaultValue = "hour") String period) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.read(id, period));
    }
}
