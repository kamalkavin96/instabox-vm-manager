package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.client.*;
import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.dto.request.storage.*;
import com.kamalkavin96.backend.oracle.dto.response.storage.*;
import com.kamalkavin96.backend.oracle.entity.*;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;
import com.kamalkavin96.backend.oracle.mapper.OracleStorageMapper;
import com.kamalkavin96.backend.oracle.repository.*;

import com.oracle.bmc.identity.IdentityClient;
import com.oracle.bmc.identity.model.AvailabilityDomain;
import com.oracle.bmc.identity.model.Compartment;
import com.oracle.bmc.identity.requests.ListAvailabilityDomainsRequest;
import com.oracle.bmc.model.BmcException;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OracleBlockStorageService {

    private final OracleBlockStorageApiClient storageClient;

    private final OracleVolumeBackupApiClient backupClient;

    private final OracleVolumeAttachmentApiClient attachmentClient;

    private final OracleTenancyApiClient tenancyApiClient;

    private final OracleCompartmentApiClient compartmentApiClient;

    private final OracleCredentialService credentialService;

    private final OracleClientFactory clientFactory;

    private final OracleStorageRepository repository;

    private final OracleTenancyRepository tenancyRepository;

    private final OracleStoragePersistenceService persistence;

    private static final List<OracleStorageType> SYNC_TYPES = List.of(

            OracleStorageType.BLOCK_VOLUME,

            OracleStorageType.BOOT_VOLUME,

            OracleStorageType.BLOCK_VOLUME_BACKUP,

            OracleStorageType.BOOT_VOLUME_BACKUP,

            OracleStorageType.VOLUME_GROUP,

            OracleStorageType.VOLUME_GROUP_BACKUP);

    public List<OracleStorageResponse> getAll(
            OracleStorageType type) {

        List<OracleStorageEntity> resources = type == null

                ? repository.findAllByOrderByDisplayNameAsc()

                : repository.findByResourceTypeOrderByDisplayNameAsc(
                        type);

        return resources.stream()

                .map(OracleStorageMapper::toResponse)

                .toList();
    }

    public List<OracleStorageResponse> getByTenancy(

            String tenancyId,

            OracleStorageType type) {

        validateTenancy(tenancyId);

        var resources = type == null

                ? repository.findByTenancyIdOrderByDisplayNameAsc(
                        tenancyId)

                : repository.findByTenancyIdAndResourceTypeOrderByDisplayNameAsc(
                        tenancyId,
                        type);

        return resources.stream()

                .map(OracleStorageMapper::toResponse)

                .toList();
    }

    public OracleStorageResponse getResource(

            String tenancyId,

            String resourceId) {

        return OracleStorageMapper.toResponse(

                find(tenancyId, resourceId));
    }

    public OracleStorageResponse syncResource(

            String tenancyId,

            String resourceId) {

        OracleStorageEntity resource = storageClient.getResource(

                find(tenancyId, resourceId));

        return OracleStorageMapper.toResponse(
                persistence.upsert(resource));
    }

    // ==================================================
    // GLOBAL SYNCHRONIZATION
    // ==================================================

    public OracleStorageSyncResponse syncAll() {

        SyncAccumulator result = new SyncAccumulator();

        var tenancies = tenancyRepository.findAllByOrderByAccountNameAsc();

        result.totalTenancies = tenancies.size();

        for (OracleTenancyEntity tenancy : tenancies) {

            syncTenancyInternal(

                    tenancy.getTenancyId(),

                    result);
        }

        return result.response();
    }

    public OracleStorageSyncResponse syncTenancy(
            String tenancyId) {

        validateTenancy(tenancyId);

        SyncAccumulator result = new SyncAccumulator();

        result.totalTenancies = 1;

        syncTenancyInternal(tenancyId, result);

        return result.response();
    }

    public OracleStorageSyncResponse syncScope(

            String tenancyId,

            String compartmentId,

            String region) {

        validateTenancy(tenancyId);

        SyncAccumulator result = new SyncAccumulator();

        result.totalTenancies = 1;

        syncScopeInternal(

                tenancyId,

                compartmentId,

                region,

                result);

        return result.response();
    }

    private void syncTenancyInternal(

            String tenancyId,

            SyncAccumulator result) {

        try {

            var credentials = credentialService.getCredentials(tenancyId);

            var regions = tenancyApiClient

                    .getSubscribedRegions(credentials)

                    .stream()

                    .filter(region -> "READY".equalsIgnoreCase(region.status()))

                    .map(region -> region.regionName())

                    .distinct()

                    .toList();

            if (regions.isEmpty()) {

                throw new IllegalStateException(
                        "No ready subscribed regions");
            }

            Set<String> compartments = new LinkedHashSet<>();

            compartments.add(tenancyId);

            for (Compartment compartment : compartmentApiClient.getAllCompartments(
                    tenancyId)) {

                if (compartment.getLifecycleState() == Compartment.LifecycleState.Active

                        && !Boolean.FALSE.equals(
                                compartment.getIsAccessible())) {

                    compartments.add(compartment.getId());
                }
            }

            for (String region : regions) {

                for (String compartmentId : compartments) {

                    syncScopeInternal(

                            tenancyId,

                            compartmentId,

                            region,

                            result);
                }
            }

        } catch (Exception exception) {

            result.fail(

                    tenancyId,

                    null,

                    null,

                    "DISCOVERY",

                    exception);
        }
    }

    private void syncScopeInternal(

            String tenancyId,

            String compartmentId,

            String region,

            SyncAccumulator result) {

        for (OracleStorageType type : SYNC_TYPES) {

            if (type == OracleStorageType.BOOT_VOLUME) {

                try {

                    for (String ad : getAvailabilityDomains(
                            tenancyId,
                            region)) {

                        syncType(

                                tenancyId,

                                compartmentId,

                                region,

                                ad,

                                type,

                                result);
                    }

                } catch (Exception exception) {

                    result.fail(

                            tenancyId,

                            compartmentId,

                            region,

                            type.name(),

                            exception);
                }

            } else {

                syncType(

                        tenancyId,

                        compartmentId,

                        region,

                        null,

                        type,

                        result);
            }
        }
    }

    private void syncType(

            String tenancyId,

            String compartmentId,

            String region,

            String availabilityDomain,

            OracleStorageType type,

            SyncAccumulator result) {

        try {

            var resources = storageClient.listResources(

                    tenancyId,

                    compartmentId,

                    region,

                    availabilityDomain,

                    type);

            persistence.saveAll(tenancyId, resources);

            resources.forEach(resource ->

            result.ids.add(

                    tenancyId + ":" +
                            resource.getResourceId()));

            result.successfulScopes++;

        } catch (Exception exception) {

            result.fail(

                    tenancyId,

                    compartmentId,

                    region,

                    type.name(),

                    exception);
        }
    }

    public List<String> getAvailabilityDomains(
            String tenancyId,
            String region) {

        try (IdentityClient client = clientFactory.createRegionalIdentityClient(
                credentialService.getAuthenticationProvider(tenancyId),
                region)) {

            return client.listAvailabilityDomains(
                    ListAvailabilityDomainsRequest.builder()
                            .compartmentId(tenancyId)
                            .build())
                    .getItems()
                    .stream()
                    .map(AvailabilityDomain::getName)
                    .toList();
        }
    }
    // ==================================================
    // CREATE
    // ==================================================

    public OracleStorageResponse createVolume(

            String tenancyId,

            OracleVolumeCreateRequest request,

            String retryToken) {

        validateTenancy(tenancyId);

        validateToken(retryToken);

        validateVpu(request.vpusPerGB(), false);

        return OracleStorageMapper.toResponse(

                persistence.upsert(

                        storageClient.createVolume(

                                tenancyId,

                                request,

                                retryToken)));
    }

    // ==================================================
    // UPDATE / RESIZE / PERFORMANCE
    // ==================================================

    public OracleStorageResponse updateVolume(

            String tenancyId,

            String resourceId,

            OracleVolumeUpdateRequest request) {

        OracleStorageEntity resource = storageClient.getResource(
                find(tenancyId, resourceId));

        requireVolume(resource);

        if (request.sizeInGBs() != null

                && resource.getSizeInGBs() != null

                && request.sizeInGBs() < resource.getSizeInGBs()) {

            throw new IllegalArgumentException(
                    "Volume capacity cannot be reduced");
        }

        validateVpu(

                request.vpusPerGB(),

                resource.getResourceType() == OracleStorageType.BOOT_VOLUME);

        return OracleStorageMapper.toResponse(

                persistence.upsert(

                        storageClient.updateVolume(

                                resource,

                                request)));
    }

    // ==================================================
    // CLONE
    // ==================================================

    public OracleStorageResponse cloneVolume(

            String tenancyId,

            String resourceId,

            OracleVolumeRestoreRequest request,

            String retryToken) {

        validateToken(retryToken);

        OracleStorageEntity source = find(tenancyId, resourceId);

        if (source.getResourceType() != OracleStorageType.BLOCK_VOLUME) {

            throw new IllegalArgumentException(
                    "This clone endpoint supports block volumes");
        }

        validateVpu(request.vpusPerGB(), false);

        if (!Objects.equals(

                source.getAvailabilityDomain(),

                request.availabilityDomain())) {

            throw new IllegalArgumentException(
                    "Clone must use the source availability domain");
        }

        return OracleStorageMapper.toResponse(

                persistence.upsert(

                        storageClient.cloneVolume(

                                source,

                                request,

                                retryToken)));
    }

    // ==================================================
    // BACKUP
    // ==================================================

    public OracleStorageResponse createBackup(

            String tenancyId,

            String resourceId,

            OracleVolumeBackupRequest request,

            String retryToken) {

        validateToken(retryToken);

        return OracleStorageMapper.toResponse(

                persistence.upsert(

                        backupClient.createBackup(

                                find(tenancyId, resourceId),

                                request,

                                retryToken)));
    }

    public OracleStorageResponse restoreBackup(

            String tenancyId,

            String resourceId,

            OracleVolumeRestoreRequest request,

            String retryToken) {

        validateToken(retryToken);

        OracleStorageEntity backup = find(tenancyId, resourceId);

        validateVpu(

                request.vpusPerGB(),

                backup.getResourceType() == OracleStorageType.BOOT_VOLUME_BACKUP);

        return OracleStorageMapper.toResponse(

                persistence.upsert(

                        backupClient.restoreBackup(

                                backup,

                                request,

                                retryToken)));
    }

    public List<OracleStorageResponse> getBackups(

            String tenancyId,

            String resourceId) {

        find(tenancyId, resourceId);

        return repository

                .findByTenancyIdAndSourceResourceId(

                        tenancyId,

                        resourceId)

                .stream()

                .map(OracleStorageMapper::toResponse)

                .toList();
    }

    // ==================================================
    // ATTACHMENTS
    // ==================================================

    public List<Map<String, Object>> getAttachments(

            String tenancyId,

            String resourceId,

            String instanceCompartmentId) {

        return attachmentClient.getAttachments(

                find(tenancyId, resourceId),

                instanceCompartmentId);
    }

    public Map<String, Object> attachVolume(

            String tenancyId,

            String resourceId,

            OracleVolumeAttachRequest request,

            String retryToken) {

        validateToken(retryToken);

        return attachmentClient.attachVolume(

                find(tenancyId, resourceId),

                request,

                retryToken);
    }

    public void detachVolume(

            String tenancyId,

            String resourceId,

            String attachmentId) {

        attachmentClient.detachVolume(

                find(tenancyId, resourceId),

                attachmentId);
    }

    // ==================================================
    // MOVE / DELETE
    // ==================================================

    public void moveResource(

            String tenancyId,

            String resourceId,

            String targetCompartmentId) {

        storageClient.changeCompartment(

                find(tenancyId, resourceId),

                targetCompartmentId);
    }

    public void deleteResource(

            String tenancyId,

            String resourceId) {

        storageClient.deleteResource(

                find(tenancyId, resourceId));

        persistence.markDeleting(

                tenancyId,

                resourceId);
    }

    // ==================================================
    // VALIDATION
    // ==================================================

    private OracleStorageEntity find(

            String tenancyId,

            String resourceId) {

        return repository

                .findByTenancyIdAndResourceId(

                        tenancyId,

                        resourceId)

                .orElseThrow(() ->

                new ResponseStatusException(

                        HttpStatus.NOT_FOUND,

                        "Storage resource not found"));
    }

    private void validateTenancy(String tenancyId) {

        if (!tenancyRepository.existsByTenancyId(tenancyId)) {

            throw new ResponseStatusException(

                    HttpStatus.NOT_FOUND,

                    "Oracle tenancy not found");
        }
    }

    private void requireVolume(
            OracleStorageEntity resource) {

        if (resource.getResourceType() != OracleStorageType.BLOCK_VOLUME

                && resource.getResourceType() != OracleStorageType.BOOT_VOLUME) {

            throw new IllegalArgumentException(
                    "Resource is not a volume");
        }
    }

    private void validateVpu(
            Long vpu,
            boolean bootVolume) {

        if (vpu == null)
            return;

        if (vpu < 0 || vpu > 120 || vpu % 10 != 0) {

            throw new IllegalArgumentException(
                    "Invalid VPU performance level");
        }

        if (bootVolume && vpu == 0) {

            throw new IllegalArgumentException(
                    "Boot volumes do not support 0 VPUs");
        }
    }

    private void validateToken(String token) {

        if (token == null
                || token.isBlank()
                || token.length() > 64) {

            throw new IllegalArgumentException(
                    "Valid Idempotency-Key header required");
        }
    }

    private static class SyncAccumulator {

        private final OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC);

        private int totalTenancies;

        private int successfulScopes;

        private final Set<String> ids = new HashSet<>();

        private final List<OracleStorageSyncResponse.SyncFailure> failures = new ArrayList<>();

        private void fail(

                String tenancyId,

                String compartmentId,

                String region,

                String type,

                Exception exception) {

            String message = exception instanceof BmcException bmc

                    ? "OCI HTTP " + bmc.getStatusCode()
                            + ", code=" + bmc.getServiceCode()
                            + ", requestId=" + bmc.getOpcRequestId()

                    : exception.getClass().getSimpleName();

            failures.add(

                    new OracleStorageSyncResponse.SyncFailure(

                            tenancyId,

                            compartmentId,

                            region,

                            type,

                            message));
        }

        private OracleStorageSyncResponse response() {

            String status = totalTenancies == 0

                    ? "EMPTY"

                    : failures.isEmpty()

                            ? "SUCCESS"

                            : successfulScopes > 0

                                    ? "PARTIAL_SUCCESS"

                                    : "FAILED";

            return new OracleStorageSyncResponse(

                    status,

                    totalTenancies,

                    successfulScopes,

                    failures.size(),

                    ids.size(),

                    startedAt,

                    OffsetDateTime.now(ZoneOffset.UTC),

                    List.copyOf(failures));
        }
    }
}