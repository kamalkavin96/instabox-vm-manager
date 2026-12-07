package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.client.OracleComputeApiClient;
import com.kamalkavin96.backend.oracle.client.OracleCompartmentApiClient;
import com.kamalkavin96.backend.oracle.client.OracleTenancyApiClient;

import com.kamalkavin96.backend.oracle.dto.request.compute.*;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleGlobalInstanceSyncResponse;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleInstanceResponse;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleInstanceSyncResponse;

import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleRegionResponse;

import com.kamalkavin96.backend.oracle.entity.OracleInstanceEntity;
import com.kamalkavin96.backend.oracle.entity.OracleTenancyEntity;
import com.kamalkavin96.backend.oracle.mapper.OracleInstanceMapper;

import com.kamalkavin96.backend.oracle.model.OracleCredentials;

import com.kamalkavin96.backend.oracle.repository.*;

import com.oracle.bmc.core.model.Instance;
import com.oracle.bmc.core.model.Vnic;
import com.oracle.bmc.identity.model.Compartment;
import com.oracle.bmc.model.BmcException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class OracleComputeInstanceService {

        private final OracleComputeApiClient computeApiClient;

        private final OracleCompartmentApiClient compartmentApiClient;

        private final OracleTenancyApiClient tenancyApiClient;

        private final OracleCredentialService credentialService;

        private final OracleInstanceRepository instanceRepository;

        private final OracleTenancyRepository tenancyRepository;

        private final OracleCompartmentRepository compartmentRepository;

        private final OracleInstancePersistenceService persistenceService;

        // ==================================================
        // GET ALL INSTANCES
        // ==================================================

        public List<OracleInstanceResponse> getAllInstances() {

                return OracleInstanceMapper.toResponseList(
                                instanceRepository.findAllByOrderByDisplayNameAsc());
        }

        // ==================================================
        // GET INSTANCES BY TENANCY
        // ==================================================

        public List<OracleInstanceResponse> getByTenancy(
                        String tenancyId) {

                validateTenancy(tenancyId);

                return OracleInstanceMapper.toResponseList(
                                instanceRepository
                                                .findByTenancyIdOrderByDisplayNameAsc(
                                                                tenancyId));
        }

        // ==================================================
        // GET INSTANCES BY COMPARTMENT
        // ==================================================

        public List<OracleInstanceResponse> getByCompartment(
                        String tenancyId,
                        String compartmentId) {

                validateCompartment(tenancyId, compartmentId);

                return OracleInstanceMapper.toResponseList(
                                instanceRepository
                                                .findByTenancyIdAndCompartmentIdOrderByDisplayNameAsc(
                                                                tenancyId,
                                                                compartmentId));
        }

        // ==================================================
        // GET INSTANCES BY REGION
        // ==================================================

        public List<OracleInstanceResponse> getByRegion(
                        String tenancyId,
                        String region) {

                validateTenancy(tenancyId);

                return OracleInstanceMapper.toResponseList(
                                instanceRepository
                                                .findByTenancyIdAndRegionOrderByDisplayNameAsc(
                                                                tenancyId,
                                                                region));
        }

        // ==================================================
        // GET INSTANCE BY DATABASE ID
        // ==================================================

        public OracleInstanceResponse getById(Long id) {

                return instanceRepository.findById(id)

                                .map(OracleInstanceMapper::toResponse)

                                .orElseThrow(() -> notFound("Oracle instance not found"));
        }

        // ==================================================
        // GET INSTANCE BY OCID
        // ==================================================

        public OracleInstanceResponse getInstance(
                        String tenancyId,
                        String instanceId) {

                return OracleInstanceMapper.toResponse(
                                findInstance(tenancyId, instanceId));
        }

        // ==================================================
        // GET INSTANCE DETAILS
        // ==================================================

        public Map<String, Object> getDetails(
                        String tenancyId,
                        String instanceId) {

                Map<String, Object> details = findInstance(tenancyId, instanceId)
                                .getInstanceDetails();

                return details == null ? Map.of() : details;
        }

        // ==================================================
        // SYNC ALL INSTANCES ACROSS TENANCY
        // ==================================================

        public OracleInstanceSyncResponse syncTenancyInstances(
                        String tenancyId) {

                validateTenancy(tenancyId);

                OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC);

                log.info(
                                "Starting tenancy-wide instance synchronization: {}",
                                tenancyId);

                OracleCredentials credentials = credentialService.getCredentials(tenancyId);

                // --------------------------------------------------
                // Discover subscribed regions
                // --------------------------------------------------

                List<String> regions = tenancyApiClient
                                .getSubscribedRegions(credentials)
                                .stream()
                                .filter(region -> "READY".equalsIgnoreCase(
                                                region.status()))
                                .map(OracleRegionResponse::regionName)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList();

                if (regions.isEmpty()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "No ready subscribed regions found");
                }

                // --------------------------------------------------
                // Discover accessible compartments
                // --------------------------------------------------

                Map<String, String> compartments = new LinkedHashMap<>();

                // Root compartment

                compartments.put(
                                tenancyId,
                                "Root Compartment");

                List<Compartment> remoteCompartments = compartmentApiClient.getAllCompartments(
                                tenancyId);

                for (Compartment compartment : remoteCompartments) {

                        if (compartment.getLifecycleState() != Compartment.LifecycleState.Active) {

                                continue;
                        }

                        if (Boolean.FALSE.equals(
                                        compartment.getIsAccessible())) {

                                continue;
                        }

                        compartments.put(
                                        compartment.getId(),
                                        compartment.getName());
                }

                // --------------------------------------------------
                // Synchronize every region and compartment
                // --------------------------------------------------

                int successfulScopes = 0;

                int failedScopes = 0;

                Set<String> synchronizedInstanceIds = new HashSet<>();

                List<OracleInstanceSyncResponse.SyncFailure> failures = new ArrayList<>();

                for (String region : regions) {

                        for (Map.Entry<String, String> compartment : compartments.entrySet()) {

                                String compartmentId = compartment.getKey();

                                String compartmentName = compartment.getValue();

                                try {

                                        log.info(
                                                        "Synchronizing instances: tenancy={}, compartment={}, region={}",
                                                        tenancyId,
                                                        compartmentName,
                                                        region);

                                        List<OracleInstanceEntity> saved = synchronizeScope(
                                                        tenancyId,
                                                        compartmentId,
                                                        region);

                                        for (OracleInstanceEntity entity : saved) {

                                                synchronizedInstanceIds.add(
                                                                entity.getInstanceId());
                                        }

                                        successfulScopes++;

                                } catch (Exception exception) {

                                        failedScopes++;

                                        String message = getSafeSyncError(exception);

                                        failures.add(
                                                        new OracleInstanceSyncResponse.SyncFailure(
                                                                        compartmentId,
                                                                        compartmentName,
                                                                        region,
                                                                        message));

                                        log.warn(
                                                        "Instance sync failed: compartment={}, region={}, reason={}",
                                                        compartmentName,
                                                        region,
                                                        message);
                                }
                        }
                }

                // --------------------------------------------------
                // Prepare synchronization summary
                // --------------------------------------------------

                int totalLocalInstances = instanceRepository
                                .findByTenancyIdOrderByDisplayNameAsc(
                                                tenancyId)
                                .size();

                String status;

                if (failedScopes == 0) {

                        status = "SUCCESS";

                } else if (successfulScopes > 0) {

                        status = "PARTIAL_SUCCESS";

                } else {

                        status = "FAILED";
                }

                OffsetDateTime completedAt = OffsetDateTime.now(ZoneOffset.UTC);

                log.info(
                                "Tenancy synchronization completed: tenancy={}, status={}, synchronized={}, successfulScopes={}, failedScopes={}",
                                tenancyId,
                                status,
                                synchronizedInstanceIds.size(),
                                successfulScopes,
                                failedScopes);

                return new OracleInstanceSyncResponse(

                                tenancyId,

                                status,

                                regions.size(),

                                compartments.size(),

                                regions.size() * compartments.size(),

                                successfulScopes,

                                failedScopes,

                                synchronizedInstanceIds.size(),

                                totalLocalInstances,

                                startedAt,

                                completedAt,

                                failures);
        }

        // ==================================================
        // SYNC INSTANCES BY COMPARTMENT AND REGION
        // ==================================================

        public List<OracleInstanceResponse> syncInstances(
                        String tenancyId,
                        String compartmentId,
                        String region) {

                validateCompartment(
                                tenancyId,
                                compartmentId);

                synchronizeScope(
                                tenancyId,
                                compartmentId,
                                region);

                return OracleInstanceMapper.toResponseList(
                                instanceRepository
                                                .findByTenancyIdAndCompartmentIdAndRegionOrderByDisplayNameAsc(
                                                                tenancyId,
                                                                compartmentId,
                                                                region));
        }

        // ==================================================
        // INTERNAL SCOPE SYNCHRONIZATION
        // ==================================================

        private List<OracleInstanceEntity> synchronizeScope(
                        String tenancyId,
                        String compartmentId,
                        String region) {

                List<Instance> instances = computeApiClient.getInstances(
                                tenancyId,
                                compartmentId,
                                region);

                List<OracleInstanceEntity> entities = new ArrayList<>();

                for (Instance instance : instances) {

                        entities.add(
                                        mapInstance(
                                                        tenancyId,
                                                        region,
                                                        instance));
                }

                return persistenceService.saveInstances(
                                tenancyId,
                                entities);
        }

        // ==================================================
        // SYNC SINGLE INSTANCE
        // ==================================================

        public OracleInstanceResponse syncInstance(
                        String tenancyId,
                        String instanceId) {

                OracleInstanceEntity existing = findInstance(
                                tenancyId,
                                instanceId);

                Instance instance = computeApiClient.getInstance(
                                tenancyId,
                                existing.getRegion(),
                                instanceId);

                return saveInstance(
                                tenancyId,
                                existing.getRegion(),
                                instance);
        }

        // ==================================================
        // CREATE INSTANCE
        // ==================================================

        public OracleInstanceResponse createInstance(
                        String tenancyId,
                        OracleInstanceCreateRequest request) {

                validateCompartment(
                                tenancyId,
                                request.compartmentId());

                validateShapeConfig(
                                request.ocpus(),
                                request.memoryInGBs());

                Instance instance = computeApiClient.createInstance(
                                tenancyId,
                                request);

                return saveInstance(
                                tenancyId,
                                request.region(),
                                instance);
        }

        // ==================================================
        // UPDATE INSTANCE
        // ==================================================

        public OracleInstanceResponse updateInstance(
                        String tenancyId,
                        String instanceId,
                        OracleInstanceUpdateRequest request) {

                OracleInstanceEntity existing = findInstance(
                                tenancyId,
                                instanceId);

                validateShapeConfig(
                                request.ocpus(),
                                request.memoryInGBs());

                if (request.displayName() == null
                                && request.shape() == null
                                && request.ocpus() == null
                                && request.freeformTags() == null
                                && request.definedTags() == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "No update fields supplied");
                }

                Instance instance = computeApiClient.updateInstance(
                                tenancyId,
                                existing.getRegion(),
                                instanceId,
                                request);

                return saveInstance(
                                tenancyId,
                                existing.getRegion(),
                                instance);
        }

        // ==================================================
        // INSTANCE LIFECYCLE ACTION
        // ==================================================

        public OracleInstanceResponse executeAction(
                        String tenancyId,
                        String instanceId,
                        OracleInstanceAction action) {

                OracleInstanceEntity existing = findInstance(
                                tenancyId,
                                instanceId);

                Instance instance = computeApiClient.executeAction(
                                tenancyId,
                                existing.getRegion(),
                                instanceId,
                                action);

                return saveInstance(
                                tenancyId,
                                existing.getRegion(),
                                instance);
        }

        // ==================================================
        // TERMINATE INSTANCE
        // ==================================================

        public void terminateInstance(
                        String tenancyId,
                        String instanceId,
                        boolean preserveBootVolume) {

                OracleInstanceEntity existing = findInstance(
                                tenancyId,
                                instanceId);

                computeApiClient.terminateInstance(
                                tenancyId,
                                existing.getRegion(),
                                instanceId,
                                preserveBootVolume);

                persistenceService.markTerminating(
                                tenancyId,
                                instanceId);
        }

        // ==================================================
        // AVAILABILITY DOMAINS
        // ==================================================

        public List<?> getAvailabilityDomains(
                        String tenancyId,
                        String region) {

                validateTenancy(tenancyId);

                return computeApiClient.getAvailabilityDomains(
                                tenancyId,
                                region);
        }

        // ==================================================
        // FAULT DOMAINS
        // ==================================================

        public List<?> getFaultDomains(
                        String tenancyId,
                        String region,
                        String availabilityDomain) {

                validateTenancy(tenancyId);

                return computeApiClient.getFaultDomains(
                                tenancyId,
                                region,
                                availabilityDomain);
        }

        // ==================================================
        // COMPUTE SHAPES
        // ==================================================

        public List<?> getShapes(
                        String tenancyId,
                        String compartmentId,
                        String region,
                        String availabilityDomain,
                        String imageId) {

                validateCompartment(
                                tenancyId,
                                compartmentId);

                return computeApiClient.getShapes(
                                tenancyId,
                                compartmentId,
                                region,
                                availabilityDomain,
                                imageId);
        }

        // ==================================================
        // OPERATING SYSTEM IMAGES
        // ==================================================

        public List<?> getImages(
                        String tenancyId,
                        String compartmentId,
                        String region,
                        String shape) {

                validateCompartment(
                                tenancyId,
                                compartmentId);

                return computeApiClient.getImages(
                                tenancyId,
                                compartmentId,
                                region,
                                shape);
        }

        // ==================================================
        // VIRTUAL CLOUD NETWORKS
        // ==================================================

        public List<?> getVcns(
                        String tenancyId,
                        String compartmentId,
                        String region) {

                validateCompartment(
                                tenancyId,
                                compartmentId);

                return computeApiClient.getVcns(
                                tenancyId,
                                compartmentId,
                                region);
        }

        // ==================================================
        // SUBNETS
        // ==================================================

        public List<?> getSubnets(
                        String tenancyId,
                        String compartmentId,
                        String region,
                        String vcnId) {

                validateCompartment(
                                tenancyId,
                                compartmentId);

                return computeApiClient.getSubnets(
                                tenancyId,
                                compartmentId,
                                region,
                                vcnId);
        }

        // ==================================================
        // SAVE INSTANCE
        // ==================================================

        private OracleInstanceResponse saveInstance(
                        String tenancyId,
                        String region,
                        Instance instance) {

                OracleInstanceEntity entity = mapInstance(
                                tenancyId,
                                region,
                                instance);

                return OracleInstanceMapper.toResponse(
                                persistenceService.upsert(entity));
        }

        // ==================================================
        // MAP INSTANCE WITH NETWORK INFORMATION
        // ==================================================

        private OracleInstanceEntity mapInstance(
                        String tenancyId,
                        String region,
                        Instance instance) {

                List<Vnic> vnics = null;

                if (instance.getLifecycleState() == Instance.LifecycleState.Running

                                || instance.getLifecycleState() == Instance.LifecycleState.Stopped) {

                        vnics = computeApiClient.getInstanceVnics(
                                        tenancyId,
                                        instance.getCompartmentId(),
                                        region,
                                        instance.getId());
                }

                if (instance.getLifecycleState() == Instance.LifecycleState.Terminated) {

                        vnics = List.of();
                }

                return OracleInstanceMapper.toEntity(
                                tenancyId,
                                region,
                                instance,
                                vnics);
        }

        // ==================================================
        // VALIDATION
        // ==================================================

        private OracleInstanceEntity findInstance(
                        String tenancyId,
                        String instanceId) {

                return instanceRepository
                                .findByTenancyIdAndInstanceId(
                                                tenancyId,
                                                instanceId)
                                .orElseThrow(() -> notFound("Oracle instance not found"));
        }

        private void validateTenancy(
                        String tenancyId) {

                if (!tenancyRepository.existsByTenancyId(
                                tenancyId)) {

                        throw notFound(
                                        "Oracle tenancy not found");
                }
        }

        private void validateCompartment(
                        String tenancyId,
                        String compartmentId) {

                validateTenancy(tenancyId);

                if (tenancyId.equals(compartmentId)) {

                        return;
                }

                if (!compartmentRepository
                                .existsByTenancyIdAndCompartmentId(
                                                tenancyId,
                                                compartmentId)) {

                        throw notFound(
                                        "Oracle compartment not found");
                }
        }

        private void validateShapeConfig(
                        Float ocpus,
                        Float memoryInGBs) {

                if ((ocpus == null) != (memoryInGBs == null)) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "OCPUs and memory must be supplied together");
                }
        }

        private ResponseStatusException notFound(
                        String message) {

                return new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                message);
        }

        private String getSafeSyncError(
                        Exception exception) {

                if (exception instanceof BmcException bmc) {

                        return String.format(
                                        "OCI request failed: HTTP %d, code=%s, requestId=%s",
                                        bmc.getStatusCode(),
                                        bmc.getServiceCode(),
                                        bmc.getOpcRequestId());
                }

                if (exception instanceof ResponseStatusException status) {

                        return "Request failed: HTTP "
                                        + status.getStatusCode().value();
                }

                return "Synchronization failed: "
                                + exception.getClass().getSimpleName();
        }

        public OracleGlobalInstanceSyncResponse syncAllTenancies() {

                OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC);

                List<OracleTenancyEntity> tenancies = tenancyRepository.findAllByOrderByAccountNameAsc();

                List<OracleInstanceSyncResponse> results = new ArrayList<>();

                List<OracleGlobalInstanceSyncResponse.TenancyFailure> failures = new ArrayList<>();

                int successfulTenancies = 0;
                int partialTenancies = 0;
                int failedTenancies = 0;
                int synchronizedInstances = 0;

                for (OracleTenancyEntity tenancy : tenancies) {

                        try {

                                log.info(
                                                "Synchronizing Oracle tenancy: {}",
                                                tenancy.getAccountName());

                                OracleInstanceSyncResponse result = syncTenancyInstances(
                                                tenancy.getTenancyId());

                                results.add(result);

                                synchronizedInstances += result.synchronizedInstances();

                                switch (result.status()) {

                                        case "SUCCESS" ->
                                                successfulTenancies++;

                                        case "PARTIAL_SUCCESS" ->
                                                partialTenancies++;

                                        default ->
                                                failedTenancies++;
                                }

                        } catch (Exception exception) {

                                failedTenancies++;

                                String message = getSafeSyncError(exception);

                                failures.add(
                                                new OracleGlobalInstanceSyncResponse.TenancyFailure(
                                                                tenancy.getTenancyId(),
                                                                tenancy.getAccountName(),
                                                                message));

                                log.warn(
                                                "Tenancy synchronization failed: {}, reason={}",
                                                tenancy.getTenancyId(),
                                                message);
                        }
                }

                String status;

                if (tenancies.isEmpty()) {

                        status = "EMPTY";

                } else if (failedTenancies == 0
                                && partialTenancies == 0) {

                        status = "SUCCESS";

                } else if (successfulTenancies > 0
                                || partialTenancies > 0) {

                        status = "PARTIAL_SUCCESS";

                } else {

                        status = "FAILED";
                }

                return new OracleGlobalInstanceSyncResponse(

                                status,

                                tenancies.size(),

                                successfulTenancies,

                                partialTenancies,

                                failedTenancies,

                                synchronizedInstances,

                                startedAt,

                                OffsetDateTime.now(ZoneOffset.UTC),

                                results,

                                failures);
        }
}