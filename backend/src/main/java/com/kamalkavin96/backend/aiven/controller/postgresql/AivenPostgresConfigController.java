package com.kamalkavin96.backend.aiven.controller.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresConfigResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.AivenPostgresConfigUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.postgresql.AivenPostgresConfigService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(
        name = "Aiven PostgreSQL Configuration",
        description = "PostgreSQL configuration management"
)
public class AivenPostgresConfigController {

    private static final String CONFIGURATION =
            "/services/{serviceId}/postgresql/configuration";

    private static final String LIVE_CONFIGURATION =
            "/credentials/{credentialId}" + CONFIGURATION;

    private final AivenPostgresConfigService configService;

    @Value("${aiven.postgresql.config-mutations.enabled:false}")
    private boolean configMutationsEnabled;

    @GetMapping(CONFIGURATION)
    @Operation(summary = "Get local PostgreSQL configuration")
    public ResponseEntity<AivenPostgresConfigResponse>
    getConfiguration(

            @PathVariable
            Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.getConfiguration(
                                serviceId
                        )
                );
    }

    @PostMapping(LIVE_CONFIGURATION + "/sync")
    @Operation(summary = "Synchronize configuration and schema")
    public ResponseEntity<AivenPostgresConfigResponse>
    syncConfiguration(

            @PathVariable
            Long credentialId,

            @PathVariable
            Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.syncConfiguration(
                                credentialId,
                                serviceId
                        )
                );
    }

    @PostMapping(LIVE_CONFIGURATION + "/schema/sync")
    @Operation(summary = "Synchronize configuration schema")
    public ResponseEntity<AivenPostgresConfigResponse>
    syncSchema(

            @PathVariable
            Long credentialId,

            @PathVariable
            Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        configService.syncSchema(
                                credentialId,
                                serviceId
                        )
                );
    }

    @PostMapping(LIVE_CONFIGURATION + "/validate")
    @Operation(summary = "Validate PostgreSQL configuration")
    public ResponseEntity<AivenMessageResponse>
    validateConfiguration(

            @PathVariable
            Long credentialId,

            @PathVariable
            Long serviceId,

            @Valid
            @RequestBody
            AivenPostgresConfigUpdateRequest request) {

        return ResponseEntity.ok(
                configService.validateConfiguration(

                        credentialId,

                        serviceId,

                        request
                )
        );
    }

    @PatchMapping(LIVE_CONFIGURATION)
    @Operation(summary = "Update PostgreSQL configuration")
    public ResponseEntity<AivenMessageResponse>
    updateConfiguration(

            @PathVariable
            Long credentialId,

            @PathVariable
            Long serviceId,

            @RequestParam
            String confirmation,

            @Valid
            @RequestBody
            AivenPostgresConfigUpdateRequest request) {

        requireMutationsEnabled();

        return ResponseEntity.ok(
                configService.updateConfiguration(

                        credentialId,

                        serviceId,

                        confirmation,

                        request
                )
        );
    }

    private void requireMutationsEnabled() {

        if (!configMutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "PostgreSQL configuration mutations are disabled"
            );
        }
    }
}