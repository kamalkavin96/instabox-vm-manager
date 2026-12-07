package com.kamalkavin96.backend.oracle.controller;

import com.kamalkavin96.backend.oracle.dto.request.storage.*;
import com.kamalkavin96.backend.oracle.dto.response.storage.*;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;
import com.kamalkavin96.backend.oracle.services.OracleBlockStorageService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/storage")
@Tag(name = "Oracle Block Storage")
public class OracleBlockStorageController {

    private static final String TENANCY =
            "/tenancy/{tenancyId}";

    private static final String RESOURCE =
            TENANCY + "/{resourceId}";

    private final OracleBlockStorageService service;


    @GetMapping
    public List<OracleStorageResponse> getAll(

            @RequestParam(required = false)
            OracleStorageType type) {

        return service.getAll(type);
    }


    @GetMapping(TENANCY)
    public List<OracleStorageResponse> getByTenancy(

            @PathVariable String tenancyId,

            @RequestParam(required = false)
            OracleStorageType type) {

        return service.getByTenancy(tenancyId, type);
    }


    @GetMapping(RESOURCE)
    public OracleStorageResponse getResource(

            @PathVariable String tenancyId,

            @PathVariable String resourceId) {

        return service.getResource(
                tenancyId,
                resourceId
        );
    }


    @PostMapping("/sync-all")
    public OracleStorageSyncResponse syncAll() {

        return service.syncAll();
    }


    @PostMapping(TENANCY + "/sync-all")
    public OracleStorageSyncResponse syncTenancy(

            @PathVariable String tenancyId) {

        return service.syncTenancy(tenancyId);
    }


    @PostMapping(TENANCY + "/sync")
    public OracleStorageSyncResponse syncScope(

            @PathVariable String tenancyId,

            @RequestParam String compartmentId,

            @RequestParam String region) {

        return service.syncScope(

                tenancyId,

                compartmentId,

                region
        );
    }


    @PostMapping(RESOURCE + "/sync")
    public OracleStorageResponse syncResource(

            @PathVariable String tenancyId,

            @PathVariable String resourceId) {

        return service.syncResource(
                tenancyId,
                resourceId
        );
    }


    @PostMapping(TENANCY + "/volumes")
    public ResponseEntity<OracleStorageResponse> createVolume(

            @PathVariable String tenancyId,

            @RequestHeader("Idempotency-Key")
            String retryToken,

            @Valid @RequestBody
            OracleVolumeCreateRequest request) {

        return ResponseEntity.accepted().body(

                service.createVolume(

                        tenancyId,

                        request,

                        retryToken
                )
        );
    }


    @PutMapping(RESOURCE)
    public OracleStorageResponse updateVolume(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @Valid @RequestBody
            OracleVolumeUpdateRequest request) {

        return service.updateVolume(

                tenancyId,

                resourceId,

                request
        );
    }


    @PostMapping(RESOURCE + "/clone")
    public ResponseEntity<OracleStorageResponse> cloneVolume(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @RequestHeader("Idempotency-Key")
            String retryToken,

            @Valid @RequestBody
            OracleVolumeRestoreRequest request) {

        return ResponseEntity.accepted().body(

                service.cloneVolume(

                        tenancyId,

                        resourceId,

                        request,

                        retryToken
                )
        );
    }


    @GetMapping(RESOURCE + "/backups")
    public List<OracleStorageResponse> getBackups(

            @PathVariable String tenancyId,

            @PathVariable String resourceId) {

        return service.getBackups(

                tenancyId,

                resourceId
        );
    }


    @PostMapping(RESOURCE + "/backups")
    public ResponseEntity<OracleStorageResponse> createBackup(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @RequestHeader("Idempotency-Key")
            String retryToken,

            @Valid @RequestBody
            OracleVolumeBackupRequest request) {

        return ResponseEntity.accepted().body(

                service.createBackup(

                        tenancyId,

                        resourceId,

                        request,

                        retryToken
                )
        );
    }


    @PostMapping(RESOURCE + "/restore")
    public ResponseEntity<OracleStorageResponse> restoreBackup(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @RequestHeader("Idempotency-Key")
            String retryToken,

            @Valid @RequestBody
            OracleVolumeRestoreRequest request) {

        return ResponseEntity.accepted().body(

                service.restoreBackup(

                        tenancyId,

                        resourceId,

                        request,

                        retryToken
                )
        );
    }


    @GetMapping(RESOURCE + "/attachments")
    public List<Map<String, Object>> getAttachments(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @RequestParam String instanceCompartmentId) {

        return service.getAttachments(

                tenancyId,

                resourceId,

                instanceCompartmentId
        );
    }


    @PostMapping(RESOURCE + "/attachments")
    public ResponseEntity<Map<String, Object>> attachVolume(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @RequestHeader("Idempotency-Key")
            String retryToken,

            @Valid @RequestBody
            OracleVolumeAttachRequest request) {

        return ResponseEntity.accepted().body(

                service.attachVolume(

                        tenancyId,

                        resourceId,

                        request,

                        retryToken
                )
        );
    }


    @DeleteMapping(RESOURCE + "/attachments/{attachmentId}")
    public ResponseEntity<Void> detachVolume(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @PathVariable String attachmentId) {

        service.detachVolume(

                tenancyId,

                resourceId,

                attachmentId
        );

        return ResponseEntity.accepted().build();
    }


    @PostMapping(RESOURCE + "/move")
    public ResponseEntity<Void> moveResource(

            @PathVariable String tenancyId,

            @PathVariable String resourceId,

            @RequestParam String targetCompartmentId) {

        service.moveResource(

                tenancyId,

                resourceId,

                targetCompartmentId
        );

        return ResponseEntity.accepted().build();
    }


    @DeleteMapping(RESOURCE)
    public ResponseEntity<Void> deleteResource(

            @PathVariable String tenancyId,

            @PathVariable String resourceId) {

        service.deleteResource(

                tenancyId,

                resourceId
        );

        return ResponseEntity.accepted().build();
    }


    @GetMapping(TENANCY + "/catalog/availability-domains")
    public List<String> getAvailabilityDomains(

            @PathVariable String tenancyId,

            @RequestParam String region) {

        return service.getAvailabilityDomains(

                tenancyId,

                region
        );
    }
}