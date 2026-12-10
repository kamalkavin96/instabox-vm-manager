package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConfigResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaConfigUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaConfigService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven Kafka Configuration", description = "Kafka service configuration management")
public class AivenKafkaConfigController {

    private static final String CONFIGURATION = "/services/{serviceId}/kafka/configuration";

    private static final String LIVE_CONFIGURATION = "/credentials/{credentialId}" + CONFIGURATION;

    private final AivenKafkaConfigService configService;

    @GetMapping(CONFIGURATION)
    @Operation(summary = "Retrieve local Kafka configuration")
    public ResponseEntity<AivenKafkaConfigResponse> getConfiguration(

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.getConfiguration(
                                serviceId));
    }

    @PostMapping(LIVE_CONFIGURATION + "/sync")
    @Operation(summary = "Synchronize Kafka configuration")
    public ResponseEntity<AivenKafkaConfigResponse> syncConfiguration(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.syncConfiguration(

                                credentialId,

                                serviceId));
    }

    @PostMapping(LIVE_CONFIGURATION + "/schema/sync")
    @Operation(summary = "Synchronize Kafka configuration schema")
    public ResponseEntity<AivenKafkaConfigResponse> syncSchema(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.syncSchema(

                                credentialId,

                                serviceId));
    }

    @PostMapping(LIVE_CONFIGURATION + "/validate")
    @Operation(summary = "Validate Kafka configuration")
    public ResponseEntity<AivenMessageResponse> validateConfiguration(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenKafkaConfigUpdateRequest request) {

        return ResponseEntity.ok()

                .body(
                        configService.validateConfiguration(

                                credentialId,

                                serviceId,

                                request));
    }

    @PatchMapping(LIVE_CONFIGURATION)
    @Operation(summary = "Update approved Kafka configuration")
    public ResponseEntity<AivenMessageResponse> updateConfiguration(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @RequestParam String confirmation,

            @Valid @RequestBody AivenKafkaConfigUpdateRequest request) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.updateConfiguration(

                                credentialId,

                                serviceId,

                                confirmation,

                                request));
    }
}