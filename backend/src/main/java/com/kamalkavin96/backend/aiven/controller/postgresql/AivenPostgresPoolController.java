package com.kamalkavin96.backend.aiven.controller.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresPoolResponse;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.postgresql.AivenPostgresPoolService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven PostgreSQL Connection Pools", description = "PostgreSQL PgBouncer connection pool management")
public class AivenPostgresPoolController {

    private static final String POOLS = "/services/{serviceId}/postgresql/connection-pools";

    private static final String LIVE_POOLS = "/credentials/{credentialId}" + POOLS;

    private final AivenPostgresPoolService poolService;

    @Value("${aiven.postgresql.pool-mutations.enabled:false}")
    private boolean poolMutationsEnabled;

    @GetMapping(POOLS)
    @Operation(summary = "List locally stored connection pools")
    public ResponseEntity<List<AivenPostgresPoolResponse>> getPools(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false") boolean includeMissing) {

        return ResponseEntity.ok(
                poolService.getPools(
                        serviceId,
                        includeMissing));
    }

    @GetMapping(POOLS + "/{poolName}")
    @Operation(summary = "Get local connection pool details")
    public ResponseEntity<AivenPostgresPoolResponse> getPool(

            @PathVariable Long serviceId,

            @PathVariable String poolName) {

        return ResponseEntity.ok(
                poolService.getPool(
                        serviceId,
                        poolName));
    }

    @PostMapping(LIVE_POOLS + "/sync")
    @Operation(summary = "Synchronize PostgreSQL connection pools")
    public ResponseEntity<List<AivenPostgresPoolResponse>> syncPools(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok(
                poolService.syncPools(
                        credentialId,
                        serviceId));
    }

    @PostMapping(LIVE_POOLS)
    @Operation(summary = "Create a PostgreSQL connection pool")
    public ResponseEntity<AivenMessageResponse> createPool(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenPostgresPoolCreateRequest request) {

        requireMutationsEnabled();

        return ResponseEntity.ok(
                poolService.createPool(
                        credentialId,
                        serviceId,
                        request));
    }

    @PutMapping(LIVE_POOLS + "/{poolName}")
    @Operation(summary = "Update a PostgreSQL connection pool")
    public ResponseEntity<AivenMessageResponse> updatePool(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String poolName,

            @Valid @RequestBody AivenPostgresPoolUpdateRequest request) {

        requireMutationsEnabled();

        return ResponseEntity.ok(
                poolService.updatePool(
                        credentialId,
                        serviceId,
                        poolName,
                        request));
    }

    @DeleteMapping(LIVE_POOLS + "/{poolName}")
    @Operation(summary = "Delete a PostgreSQL connection pool")
    public ResponseEntity<AivenMessageResponse> deletePool(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String poolName,

            @RequestParam String confirmation) {

        requireMutationsEnabled();

        return ResponseEntity.ok(
                poolService.deletePool(
                        credentialId,
                        serviceId,
                        poolName,
                        confirmation));
    }

    private void requireMutationsEnabled() {

        if (!poolMutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "PostgreSQL connection pool mutations are disabled");
        }
    }
}