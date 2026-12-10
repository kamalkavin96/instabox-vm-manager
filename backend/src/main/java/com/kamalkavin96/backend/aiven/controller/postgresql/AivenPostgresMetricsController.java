package com.kamalkavin96.backend.aiven.controller.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresMetricsResponse;

import com.kamalkavin96.backend.aiven.service.postgresql.AivenPostgresMetricsService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven PostgreSQL Monitoring", description = "PostgreSQL service metrics and monitoring")
public class AivenPostgresMetricsController {

    private static final String METRICS = "/credentials/{credentialId}"
            + "/services/{serviceId}"
            + "/postgresql/metrics";

    private final AivenPostgresMetricsService metricsService;

    @GetMapping(METRICS)
    @Operation(summary = "Retrieve PostgreSQL monitoring metrics")
    public ResponseEntity<AivenPostgresMetricsResponse> getMetrics(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Parameter(description = "Metrics period: hour, day, week, month, year") @RequestParam(defaultValue = "hour") String period) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        metricsService.getMetrics(

                                credentialId,

                                serviceId,

                                period));
    }
}