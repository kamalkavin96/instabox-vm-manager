package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.*;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaConnectionService;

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
@Tag(

        name = "Aiven Kafka Connection",

        description = "Kafka connection details and client configurations")
public class AivenKafkaConnectionController {

    private static final String CONNECTION = "/credentials/{credentialId}"
            + "/services/{serviceId}"
            + "/kafka/connection";

    private final AivenKafkaConnectionService connectionService;

    @Value("${aiven.kafka.connection.enabled:false}")
    private boolean connectionEnabled;

    /**
     * Retrieve Kafka connection details.
     */
    @GetMapping(CONNECTION)
    @Operation(summary = "Get Kafka connection details")
    public ResponseEntity<AivenKafkaConnectionResponse> getConnectionDetails(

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

    /**
     * Generate Kafka client configurations.
     */
    @GetMapping(CONNECTION + "/configurations")
    @Operation(summary = "Generate Kafka client configurations")
    public ResponseEntity<AivenKafkaConnectionConfigResponse> getConfigurations(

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

    /**
     * Download the Kafka project CA certificate.
     */
    @GetMapping(CONNECTION + "/ca-certificate")
    @Operation(summary = "Download Kafka project CA certificate")
    public ResponseEntity<byte[]> downloadCaCertificate(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        requireConnectionEnabled();

        String certificate = connectionService.getCaCertificate(

                credentialId,

                serviceId);

        byte[] content = certificate.getBytes(
                StandardCharsets.UTF_8);

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .contentType(
                        MediaType.APPLICATION_OCTET_STREAM)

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

                    "Kafka connection information is disabled");
        }
    }
}