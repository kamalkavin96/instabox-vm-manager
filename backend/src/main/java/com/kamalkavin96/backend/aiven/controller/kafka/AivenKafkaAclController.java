package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaAclResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaAclCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaAclDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaAclService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven Kafka ACLs", description = "Aiven-style Kafka access control management")
public class AivenKafkaAclController {

    private static final String ACLS = "/services/{serviceId}/kafka/acls";

    private static final String LIVE_ACLS = "/credentials/{credentialId}" + ACLS;

    private final AivenKafkaAclService aclService;

    @GetMapping(ACLS)
    @Operation(summary = "List locally synchronized Kafka ACLs")
    public ResponseEntity<List<AivenKafkaAclResponse>> getAcls(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false") boolean includeMissing) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        aclService.getAcls(
                                serviceId,
                                includeMissing));
    }

    @GetMapping(ACLS + "/{aclId}")
    @Operation(summary = "Retrieve individual local Kafka ACL")
    public ResponseEntity<AivenKafkaAclResponse> getAcl(

            @PathVariable Long serviceId,

            @PathVariable String aclId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        aclService.getAcl(
                                serviceId,
                                aclId));
    }

    @PostMapping(LIVE_ACLS + "/sync")
    @Operation(summary = "Synchronize Kafka ACLs")
    public ResponseEntity<List<AivenKafkaAclResponse>> syncAcls(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        aclService.syncAcls(
                                credentialId,
                                serviceId));
    }

    @PostMapping(LIVE_ACLS)
    @Operation(summary = "Create Kafka ACL")
    public ResponseEntity<List<AivenKafkaAclDto>> createAcl(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenKafkaAclCreateRequest request) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        aclService.createAcl(
                                credentialId,
                                serviceId,
                                request));
    }

    @DeleteMapping(LIVE_ACLS + "/{aclId}")
    @Operation(summary = "Delete Kafka ACL")
    public ResponseEntity<AivenMessageResponse> deleteAcl(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String aclId,

            @RequestParam String confirmation) {

        return ResponseEntity.ok(

                aclService.deleteAcl(
                        credentialId,
                        serviceId,
                        aclId,
                        confirmation));
    }
}