package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.client.*;
import com.kamalkavin96.backend.oracle.dto.request.objectstorage.*;
import com.kamalkavin96.backend.oracle.dto.response.objectstorage.*;
import com.kamalkavin96.backend.oracle.entity.*;
import com.kamalkavin96.backend.oracle.mapper.OracleBucketMapper;
import com.kamalkavin96.backend.oracle.repository.*;

import com.oracle.bmc.identity.model.Compartment;
import com.oracle.bmc.model.BmcException;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OracleObjectStorageService {

    private final OracleObjectStorageApiClient storageClient;

    private final OracleTenancyApiClient tenancyApiClient;

    private final OracleCompartmentApiClient compartmentApiClient;

    private final OracleCredentialService credentialService;

    private final OracleTenancyRepository tenancyRepository;

    private final OracleBucketRepository repository;

    private final OracleBucketPersistenceService persistence;


    // ==================================================
    // LOCAL INVENTORY
    // ==================================================

    public List<OracleBucketResponse> getAllBuckets() {

        return repository.findAllByOrderByBucketNameAsc()

                .stream()

                .map(OracleBucketMapper::toResponse)

                .toList();
    }


    public List<OracleBucketResponse> getByTenancy(
            String tenancyId) {

        return repository.findByTenancyIdOrderByBucketNameAsc(
                        tenancyId
                )

                .stream()

                .map(OracleBucketMapper::toResponse)

                .toList();
    }


    public OracleBucketResponse getBucket(Long id) {

        return OracleBucketMapper.toResponse(find(id));
    }


    public String getNamespace(
            String tenancyId,
            String region) {

        return storageClient.getNamespace(
                tenancyId,
                region
        );
    }


    // ==================================================
    // SYNCHRONIZATION
    // ==================================================

    public OracleBucketSyncResponse syncAll() {

        SyncResult result = new SyncResult();

        var tenancies =
                tenancyRepository.findAllByOrderByAccountNameAsc();

        result.totalTenancies = tenancies.size();

        for (OracleTenancyEntity tenancy : tenancies) {

            syncTenancyInternal(

                    tenancy.getTenancyId(),

                    result
            );
        }

        return result.response();
    }


    public OracleBucketSyncResponse syncTenancy(
            String tenancyId) {

        credentialService.getCredentials(tenancyId);

        SyncResult result = new SyncResult();

        result.totalTenancies = 1;

        syncTenancyInternal(tenancyId, result);

        return result.response();
    }


    public OracleBucketSyncResponse syncScope(

            String tenancyId,

            String compartmentId,

            String region) {

        SyncResult result = new SyncResult();

        result.totalTenancies = 1;

        try {

            String namespace = storageClient.getNamespace(
                    tenancyId,
                    region
            );

            syncScopeInternal(

                    tenancyId,

                    compartmentId,

                    region,

                    namespace,

                    result
            );

        } catch (Exception exception) {

            result.fail(
                    tenancyId,
                    compartmentId,
                    region,
                    exception
            );
        }

        return result.response();
    }


    private void syncTenancyInternal(

            String tenancyId,

            SyncResult result) {

        try {

            var credentials =
                    credentialService.getCredentials(tenancyId);

            List<String> regions = tenancyApiClient

                    .getSubscribedRegions(credentials)

                    .stream()

                    .filter(region ->
                            "READY".equalsIgnoreCase(region.status())
                    )

                    .map(region -> region.regionName())

                    .distinct()

                    .toList();

            if (regions.isEmpty()) {

                throw new IllegalStateException(
                        "No ready subscribed regions"
                );
            }

            Set<String> compartments =
                    new LinkedHashSet<>();

            compartments.add(tenancyId);

            for (Compartment compartment :
                    compartmentApiClient.getAllCompartments(
                            tenancyId
                    )) {

                if (compartment.getLifecycleState()
                        == Compartment.LifecycleState.Active

                        && !Boolean.FALSE.equals(
                                compartment.getIsAccessible()
                        )) {

                    compartments.add(compartment.getId());
                }
            }

            String namespace = storageClient.getNamespace(

                    tenancyId,

                    regions.getFirst()
            );

            for (String region : regions) {

                for (String compartmentId : compartments) {

                    syncScopeInternal(

                            tenancyId,

                            compartmentId,

                            region,

                            namespace,

                            result
                    );
                }
            }

        } catch (Exception exception) {

            result.fail(

                    tenancyId,

                    null,

                    null,

                    exception
            );
        }
    }


    private void syncScopeInternal(

            String tenancyId,

            String compartmentId,

            String region,

            String namespace,

            SyncResult result) {

        try {

            List<OracleBucketEntity> buckets =
                    storageClient.listBuckets(

                            tenancyId,

                            compartmentId,

                            region,

                            namespace
                    );

            persistence.saveAll(
                    tenancyId,
                    buckets
            );

            buckets.forEach(bucket ->

                    result.bucketKeys.add(

                            tenancyId + ":" +

                            region + ":" +

                            namespace + ":" +

                            bucket.getBucketName()
                    )
            );

            result.successfulScopes++;

        } catch (Exception exception) {

            result.fail(

                    tenancyId,

                    compartmentId,

                    region,

                    exception
            );
        }
    }


    public OracleBucketResponse syncBucket(Long id) {

        return OracleBucketMapper.toResponse(

                persistence.upsert(

                        storageClient.getBucket(find(id))
                )
        );
    }


    // ==================================================
    // BUCKET MANAGEMENT
    // ==================================================

    public OracleBucketResponse createBucket(

            String tenancyId,

            OracleBucketCreateRequest request) {

        return OracleBucketMapper.toResponse(

                persistence.upsert(

                        storageClient.createBucket(

                                tenancyId,

                                request
                        )
                )
        );
    }


    public OracleBucketResponse updateBucket(

            Long id,

            OracleBucketUpdateRequest request) {

        return OracleBucketMapper.toResponse(

                persistence.upsert(

                        storageClient.updateBucket(

                                find(id),

                                request
                        )
                )
        );
    }


    public void deleteBucket(Long id) {

        OracleBucketEntity bucket = find(id);

        storageClient.deleteBucket(bucket);

        persistence.deleteLocal(
                bucket.getTenancyId(),
                id
        );
    }


    // ==================================================
    // OBJECT MANAGEMENT
    // ==================================================

    public OracleObjectListResponse listObjects(

            Long id,

            String prefix,

            String start,

            boolean recursive,

            int limit) {

        return storageClient.listObjects(

                find(id),

                prefix,

                start,

                recursive,

                limit
        );
    }


    public void uploadObject(

            Long id,

            String objectName,

            MultipartFile file,

            boolean overwrite) throws IOException {

        validateObjectName(objectName);

        storageClient.uploadObject(

                find(id),

                objectName,

                file,

                overwrite
        );
    }


    public void downloadObject(

            Long id,

            String objectName,

            HttpServletResponse response
    ) throws IOException {

        validateObjectName(objectName);

        storageClient.downloadObject(

                find(id),

                objectName,

                response
        );
    }


    public Map<String, Object> getObjectMetadata(

            Long id,

            String objectName) {

        validateObjectName(objectName);

        return storageClient.getObjectMetadata(

                find(id),

                objectName
        );
    }


    public void createFolder(

            Long id,

            String folderName) {

        validateObjectName(folderName);

        storageClient.createFolder(

                find(id),

                folderName
        );
    }


    public void renameObject(

            Long id,

            String oldName,

            String newName) {

        validateObjectName(oldName);

        validateObjectName(newName);

        if (oldName.equals(newName)) {

            throw new IllegalArgumentException(
                    "New name must be different"
            );
        }

        storageClient.renameObject(

                find(id),

                oldName,

                newName
        );
    }


    public void deleteObject(

            Long id,

            String objectName,

            String versionId) {

        validateObjectName(objectName);

        storageClient.deleteObject(

                find(id),

                objectName,

                versionId
        );
    }


    public void restoreObject(

            Long id,

            String objectName,

            int hours) {

        validateObjectName(objectName);

        if (hours < 1 || hours > 240) {

            throw new IllegalArgumentException(
                    "Restore duration must be between 1 and 240 hours"
            );
        }

        storageClient.restoreObject(

                find(id),

                objectName,

                hours
        );
    }


    private OracleBucketEntity find(Long id) {

        return repository.findById(id)

                .orElseThrow(() ->

                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Oracle bucket not found"
                        )
                );
    }


    private void validateObjectName(String name) {

        if (name == null

                || name.isBlank()

                || name.getBytes(
                        java.nio.charset.StandardCharsets.UTF_8
                ).length > 1024

                || name.chars().anyMatch(Character::isISOControl)) {

            throw new IllegalArgumentException(
                    "Invalid object name"
            );
        }
    }


    private static class SyncResult {

        private int totalTenancies;

        private int successfulScopes;

        private final Set<String> bucketKeys =
                new HashSet<>();

        private final List<OracleBucketSyncResponse.SyncFailure>
                failures = new ArrayList<>();


        private void fail(

                String tenancyId,

                String compartmentId,

                String region,

                Exception exception) {

            String message = exception instanceof BmcException bmc

                    ? "OCI HTTP " + bmc.getStatusCode()

                      + ", code=" + bmc.getServiceCode()

                      + ", requestId=" + bmc.getOpcRequestId()

                    : exception.getClass().getSimpleName();

            failures.add(

                    new OracleBucketSyncResponse.SyncFailure(

                            tenancyId,

                            compartmentId,

                            region,

                            message
                    )
            );
        }


        private OracleBucketSyncResponse response() {

            String status = totalTenancies == 0

                    ? "EMPTY"

                    : failures.isEmpty()

                        ? "SUCCESS"

                        : successfulScopes > 0

                            ? "PARTIAL_SUCCESS"

                            : "FAILED";

            return new OracleBucketSyncResponse(

                    status,

                    totalTenancies,

                    successfulScopes,

                    failures.size(),

                    bucketKeys.size(),

                    List.copyOf(failures)
            );
        }
    }
}