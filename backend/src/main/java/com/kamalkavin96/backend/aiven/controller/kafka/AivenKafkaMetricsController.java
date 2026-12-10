package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaMetricsResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaMetricsService;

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
@Tag(

        name = "Aiven Kafka Monitoring",

        description = "Kafka service and topic metrics management"
)
public class AivenKafkaMetricsController {

    private static final String METRICS =
            "/credentials/{credentialId}"
                    + "/services/{serviceId}"
                    + "/kafka/metrics";

    private final AivenKafkaMetricsService metricsService;

    /**
     * Retrieve Kafka service or topic monitoring metrics.
     */
    @GetMapping(METRICS)
    @Operation(

            summary = "Retrieve Kafka monitoring metrics",

            description = """
                    Retrieve Kafka service-level or topic-level
                    monitoring metrics for the selected period.
                    """
    )
    public ResponseEntity<AivenKafkaMetricsResponse> getMetrics(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Parameter(
                    description = "Metrics period: hour, day, week, month, year"
            )
            @RequestParam(defaultValue = "hour")
            String period,

            @Parameter(
                    description = "Optional Kafka topic name"
            )
            @RequestParam(required = false)
            String topicName) {

        return ResponseEntity.ok()

                .cacheControl(
                        CacheControl.noStore()
                )

                .body(

                        metricsService.getMetrics(

                                credentialId,

                                serviceId,

                                period,

                                topicName
                        )
                );
    }
}