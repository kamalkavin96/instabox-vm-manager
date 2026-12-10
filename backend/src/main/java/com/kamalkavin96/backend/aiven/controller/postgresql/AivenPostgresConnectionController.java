package com.kamalkavin96.backend.aiven.controller.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.*;

import com.kamalkavin96.backend.aiven.service.postgresql.AivenPostgresConnectionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven PostgreSQL Connection", description = "PostgreSQL connection details and configurations")
public class AivenPostgresConnectionController {

    private static final String CONNECTION = "/credentials/{credentialId}"
            + "/services/{serviceId}"
            + "/postgresql/connection";

    private final AivenPostgresConnectionService connectionService;

    @Value("${aiven.postgresql.connection.enabled:false}")
    private boolean connectionEnabled;

    @GetMapping(CONNECTION)
    @Operation(summary = "Get PostgreSQL connection details")
    public ResponseEntity<AivenPostgresConnectionResponse> getConnectionDetails(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        requireConnectionEnabled();

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        connectionService.getConnectionDetails(
                                credentialId,
                                serviceId));
    }

    @GetMapping(CONNECTION + "/configurations")
    @Operation(summary = "Generate PostgreSQL connection configurations")
    public ResponseEntity<AivenPostgresConnectionConfigResponse> getConfigurations(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        requireConnectionEnabled();

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        connectionService.getConfigurations(
                                credentialId,
                                serviceId));
    }

    @GetMapping(CONNECTION + "/ca-certificate")
    @Operation(summary = "Download PostgreSQL project CA certificate")
    public ResponseEntity<byte[]> downloadCaCertificate(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        requireConnectionEnabled();

        String certificate = connectionService.getCaCertificate(
                credentialId,
                serviceId);

        byte[] content = certificate.getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .contentType(MediaType.APPLICATION_OCTET_STREAM)

                .contentLength(content.length)

                .header(
                        HttpHeaders.CONTENT_DISPOSITION,

                        ContentDisposition.attachment()
                                .filename("ca.pem")
                                .build()
                                .toString())

                .body(content);
    }

    private void requireConnectionEnabled() {

        if (!connectionEnabled) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "PostgreSQL connection information is disabled");
        }
    }
}