package com.kamalkavin96.backend.jobengine.controller;

import java.security.Principal;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeSettings;
import com.kamalkavin96.backend.jobengine.dto.request.*;
import com.kamalkavin96.backend.jobengine.services.JobConfigurationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/jobs/config")
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
@Tag(
        name = "Job Engine Configuration",
        description = "Dynamic runtime configuration management")
public class JobConfigurationController {

    private final JobConfigurationService service;

    // =====================================================
    // GET CONFIGURATION
    // =====================================================

    @GetMapping
    @Operation(summary = "Get effective runtime configuration")
    public ResponseEntity<JobRuntimeSettings>
            getConfiguration() {

        return ResponseEntity.ok(

                service.getConfiguration());
    }

    // =====================================================
    // GET PROVIDERS
    // =====================================================

    @GetMapping("/providers")
    @Operation(summary = "Get all provider configurations")
    public ResponseEntity<
            Map<String, JobRuntimeSettings.ProviderSettings>>
            getProviders() {

        return ResponseEntity.ok(

                service.getProviders());
    }

    @GetMapping("/providers/{provider}")
    @Operation(summary = "Get provider configuration")
    public ResponseEntity<JobRuntimeSettings.ProviderSettings>
            getProvider(

                    @PathVariable String provider) {

        return ResponseEntity.ok(

                service.getProvider(provider));
    }

    // =====================================================
    // UPDATE PROCESSOR
    // =====================================================

    @PatchMapping("/processor")
    @Operation(summary = "Update processor runtime configuration")
    public ResponseEntity<JobRuntimeSettings>
            updateProcessor(

                    @Valid @RequestBody
                    JobProcessorConfigRequest request,

                    Principal principal) {

        return ResponseEntity.ok(

                service.updateProcessor(

                        request,

                        getUpdatedBy(principal)));
    }

    // =====================================================
    // UPDATE PROVIDER
    // =====================================================

    @PatchMapping("/providers/{provider}")
    @Operation(summary = "Update provider runtime configuration")
    public ResponseEntity<JobRuntimeSettings.ProviderSettings>
            updateProvider(

                    @PathVariable String provider,

                    @Valid @RequestBody
                    JobProviderConfigRequest request,

                    Principal principal) {

        return ResponseEntity.ok(

                service.updateProvider(

                        provider,

                        request,

                        getUpdatedBy(principal)));
    }

    // =====================================================
    // UPDATE RETRY
    // =====================================================

    @PatchMapping("/retry")
    @Operation(summary = "Enable or disable automatic retries")
    public ResponseEntity<JobRuntimeSettings>
            updateRetry(

                    @Valid @RequestBody
                    JobRetryConfigRequest request,

                    Principal principal) {

        return ResponseEntity.ok(

                service.updateRetry(

                        request,

                        getUpdatedBy(principal)));
    }

    // =====================================================
    // UPDATE RECOVERY
    // =====================================================

    @PatchMapping("/recovery")
    @Operation(summary = "Enable or disable automatic recovery")
    public ResponseEntity<JobRuntimeSettings>
            updateRecovery(

                    @Valid @RequestBody
                    JobRecoveryConfigRequest request,

                    Principal principal) {

        return ResponseEntity.ok(

                service.updateRecovery(

                        request,

                        getUpdatedBy(principal)));
    }

    // =====================================================
    // UPDATE KAFKA
    // =====================================================

    @PatchMapping("/kafka")
    @Operation(summary = "Update Kafka listener concurrency")
    public ResponseEntity<JobRuntimeSettings>
            updateKafka(

                    @Valid @RequestBody
                    JobKafkaConfigRequest request,

                    Principal principal) {

        return ResponseEntity.ok(

                service.updateKafka(

                        request,

                        getUpdatedBy(principal)));
    }

    // =====================================================
    // RESET CONFIGURATION
    // =====================================================

    @DeleteMapping("/overrides")
    @Operation(summary = "Reset runtime configuration to YAML defaults")
    public ResponseEntity<JobRuntimeSettings>
            reset(Principal principal) {

        return ResponseEntity.ok(

                service.reset(

                        getUpdatedBy(principal)));
    }

    private String getUpdatedBy(
            Principal principal) {

        return principal == null

                ? "local-admin"

                : principal.getName();
    }
}