package com.kamalkavin96.backend.oracle.controller;

import com.kamalkavin96.backend.oracle.services.OracleObjectStorageService;
import com.kamalkavin96.backend.oracle.dto.request.objectstorage.*;
import com.kamalkavin96.backend.oracle.dto.response.objectstorage.*;

import lombok.RequiredArgsConstructor;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import io.swagger.v3.oas.annotations.tags.Tag;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/object-storage")
@Tag(name = "Oracle Object Storage")
public class OracleObjectStorageController {

    private final OracleObjectStorageService service;


    @GetMapping
    public List<OracleBucketResponse> getAllBuckets() {

        return service.getAllBuckets();
    }


    @GetMapping("/tenancy/{tenancyId}")
    public List<OracleBucketResponse> getByTenancy(

            @PathVariable String tenancyId) {

        return service.getByTenancy(tenancyId);
    }


    @GetMapping("/tenancy/{tenancyId}/namespace")
    public Map<String, String> getNamespace(

            @PathVariable String tenancyId,

            @RequestParam String region) {

        return Map.of(

                "namespace",

                service.getNamespace(
                        tenancyId,
                        region
                )
        );
    }


    @GetMapping("/{id}")
    public OracleBucketResponse getBucket(

            @PathVariable Long id) {

        return service.getBucket(id);
    }


    @PostMapping("/sync-all")
    public OracleBucketSyncResponse syncAll() {

        return service.syncAll();
    }


    @PostMapping("/tenancy/{tenancyId}/sync-all")
    public OracleBucketSyncResponse syncTenancy(

            @PathVariable String tenancyId) {

        return service.syncTenancy(tenancyId);
    }


    @PostMapping("/tenancy/{tenancyId}/sync")
    public OracleBucketSyncResponse syncScope(

            @PathVariable String tenancyId,

            @RequestParam String compartmentId,

            @RequestParam String region) {

        return service.syncScope(

                tenancyId,

                compartmentId,

                region
        );
    }


    @PostMapping("/{id}/sync")
    public OracleBucketResponse syncBucket(

            @PathVariable Long id) {

        return service.syncBucket(id);
    }


    @PostMapping("/tenancy/{tenancyId}")
    public ResponseEntity<OracleBucketResponse> createBucket(

            @PathVariable String tenancyId,

            @Valid @RequestBody OracleBucketCreateRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .body(service.createBucket(
                        tenancyId,
                        request
                ));
    }


    @PutMapping("/{id}")
    public OracleBucketResponse updateBucket(

            @PathVariable Long id,

            @Valid @RequestBody OracleBucketUpdateRequest request) {

        return service.updateBucket(id, request);
    }


    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBucket(

            @PathVariable Long id) {

        service.deleteBucket(id);

        return ResponseEntity.noContent().build();
    }


    @GetMapping("/{id}/objects")
    public OracleObjectListResponse listObjects(

            @PathVariable Long id,

            @RequestParam(defaultValue = "")
            String prefix,

            @RequestParam(required = false)
            String start,

            @RequestParam(defaultValue = "false")
            boolean recursive,

            @RequestParam(defaultValue = "100")
            int limit) {

        return service.listObjects(

                id,

                prefix,

                start,

                recursive,

                limit
        );
    }


    @PostMapping(
            value = "/{id}/objects/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Void> uploadObject(

            @PathVariable Long id,

            @RequestParam String objectName,

            @RequestParam("file") MultipartFile file,

            @RequestParam(defaultValue = "false")
            boolean overwrite

    ) throws IOException {

        service.uploadObject(

                id,

                objectName,

                file,

                overwrite
        );

        return ResponseEntity.status(
                HttpStatus.CREATED
        ).build();
    }


    @GetMapping("/{id}/objects/download")
    public void downloadObject(

            @PathVariable Long id,

            @RequestParam String objectName,

            HttpServletResponse response

    ) throws IOException {

        service.downloadObject(
                id,
                objectName,
                response
        );
    }


    @GetMapping("/{id}/objects/metadata")
    public Map<String, Object> getObjectMetadata(

            @PathVariable Long id,

            @RequestParam String objectName) {

        return service.getObjectMetadata(
                id,
                objectName
        );
    }


    @PostMapping("/{id}/folders")
    public ResponseEntity<Void> createFolder(

            @PathVariable Long id,

            @RequestParam String folderName) {

        service.createFolder(id, folderName);

        return ResponseEntity.status(
                HttpStatus.CREATED
        ).build();
    }


    @PostMapping("/{id}/objects/rename")
    public ResponseEntity<Void> renameObject(

            @PathVariable Long id,

            @RequestParam String oldName,

            @RequestParam String newName) {

        service.renameObject(

                id,

                oldName,

                newName
        );

        return ResponseEntity.noContent().build();
    }


    @DeleteMapping("/{id}/objects")
    public ResponseEntity<Void> deleteObject(

            @PathVariable Long id,

            @RequestParam String objectName,

            @RequestParam(required = false)
            String versionId) {

        service.deleteObject(

                id,

                objectName,

                versionId
        );

        return ResponseEntity.noContent().build();
    }


    @PostMapping("/{id}/objects/restore")
    public ResponseEntity<Void> restoreObject(

            @PathVariable Long id,

            @RequestParam String objectName,

            @RequestParam(defaultValue = "24")
            int hours) {

        service.restoreObject(

                id,

                objectName,

                hours
        );

        return ResponseEntity.accepted().build();
    }
}