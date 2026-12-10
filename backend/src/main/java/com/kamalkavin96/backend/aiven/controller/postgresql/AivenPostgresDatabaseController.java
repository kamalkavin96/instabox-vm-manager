package com.kamalkavin96.backend.aiven.controller.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresDatabaseResponse;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.AivenPostgresDatabaseCreateRequest;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.postgresql.AivenPostgresDatabaseService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven PostgreSQL Databases", description = "PostgreSQL logical database management")
public class AivenPostgresDatabaseController {

    private static final String DATABASES = "/services/{serviceId}/postgresql/databases";

    private static final String LIVE_DATABASES = "/credentials/{credentialId}" + DATABASES;

    private final AivenPostgresDatabaseService databaseService;

    @GetMapping(DATABASES)
    @Operation(summary = "List locally stored PostgreSQL databases")
    public ResponseEntity<List<AivenPostgresDatabaseResponse>> getDatabases(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false") boolean includeMissing) {

        return ResponseEntity.ok(

                databaseService.getDatabases(
                        serviceId,
                        includeMissing));
    }

    @PostMapping(LIVE_DATABASES + "/sync")
    @Operation(summary = "Synchronize PostgreSQL databases")
    public ResponseEntity<List<AivenPostgresDatabaseResponse>> syncDatabases(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok(

                databaseService.syncDatabases(
                        credentialId,
                        serviceId));
    }

    @PostMapping(LIVE_DATABASES)
    @Operation(summary = "Create a PostgreSQL database")
    public ResponseEntity<AivenMessageResponse> createDatabase(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenPostgresDatabaseCreateRequest request) {

        return ResponseEntity.ok(

                databaseService.createDatabase(
                        credentialId,
                        serviceId,
                        request));
    }

    @DeleteMapping(LIVE_DATABASES + "/{databaseName}")
    @Operation(summary = "Delete a PostgreSQL database")
    public ResponseEntity<AivenMessageResponse> deleteDatabase(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String databaseName,

            @RequestParam String confirmation) {

        return ResponseEntity.ok(

                databaseService.deleteDatabase(
                        credentialId,
                        serviceId,
                        databaseName,
                        confirmation));
    }
}