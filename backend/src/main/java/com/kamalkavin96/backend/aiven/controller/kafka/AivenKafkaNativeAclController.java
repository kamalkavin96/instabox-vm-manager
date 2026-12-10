package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaNativeAclRequest;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaNativeAclResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaNativeAclService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(

        name = "Aiven Kafka Native ACL",

        description = "Native Apache Kafka access control management")
public class AivenKafkaNativeAclController {

    private static final String NATIVE_ACLS =

            "/credentials/{credentialId}"

                    + "/services/{serviceId}"

                    + "/kafka/native-acls";

    private final AivenKafkaNativeAclService nativeAclService;

    @GetMapping(NATIVE_ACLS)
    @Operation(summary = "List native Kafka ACLs")
    public ResponseEntity<List<AivenKafkaNativeAclResponse>> getAcls(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(

                        nativeAclService.getAcls(

                                credentialId,

                                serviceId));
    }

    @GetMapping(NATIVE_ACLS + "/{aclId}")
    @Operation(summary = "Get native Kafka ACL details")
    public ResponseEntity<AivenKafkaNativeAclResponse> getAcl(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String aclId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(

                        nativeAclService.getAcl(

                                credentialId,

                                serviceId,

                                aclId));
    }

    @PostMapping(NATIVE_ACLS)
    @Operation(summary = "Create a native Kafka ACL")
    public ResponseEntity<AivenKafkaNativeAclResponse> createAcl(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenKafkaNativeAclRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .cacheControl(CacheControl.noStore())

                .body(

                        nativeAclService.createAcl(

                                credentialId,

                                serviceId,

                                request));
    }

    @DeleteMapping(NATIVE_ACLS + "/{aclId}")
    @Operation(summary = "Delete a native Kafka ACL")
    public ResponseEntity<Void> deleteAcl(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String aclId) {

        nativeAclService.deleteAcl(

                credentialId,

                serviceId,

                aclId);

        return ResponseEntity.noContent()

                .cacheControl(CacheControl.noStore())

                .build();
    }
}