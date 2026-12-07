package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.client.*;

import com.kamalkavin96.backend.oracle.dto.request.heatwave.*;
import com.kamalkavin96.backend.oracle.dto.response.heatwave.*;

import com.kamalkavin96.backend.oracle.entity.*;
import com.kamalkavin96.backend.oracle.mapper.OracleHeatWaveClusterMapper;
import com.kamalkavin96.backend.oracle.mapper.OracleHeatWaveMapper;
import com.kamalkavin96.backend.oracle.model.OracleCredentials;
import com.kamalkavin96.backend.oracle.repository.*;

import com.oracle.bmc.mysql.model.DbSystem;
import com.oracle.bmc.mysql.model.HeatWaveCluster;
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
public class OracleHeatWaveService {

        private final OracleHeatWaveApiClient heatWaveApiClient;

        private final OracleTenancyApiClient tenancyApiClient;

        private final OracleCompartmentApiClient compartmentApiClient;

        private final OracleCredentialService credentialService;

        private final OracleHeatWaveRepository repository;

        private final OracleTenancyRepository tenancyRepository;

        private final OracleHeatWavePersistenceService persistenceService;

        // ==================================================
        // GET ALL
        // ==================================================

        public List<OracleHeatWaveResponse> getAll() {

                return OracleHeatWaveMapper.toResponseList(
                                repository.findAllByOrderByDisplayNameAsc());
        }

        // ==================================================
        // GET BY TENANCY
        // ==================================================

        public List<OracleHeatWaveResponse> getByTenancy(
                        String tenancyId) {

                validateTenancy(tenancyId);

                return OracleHeatWaveMapper.toResponseList(

                                repository.findByTenancyIdOrderByDisplayNameAsc(
                                                tenancyId));
        }

        // ==================================================
        // GET BY COMPARTMENT
        // ==================================================

        public List<OracleHeatWaveResponse> getByCompartment(
                        String tenancyId,
                        String compartmentId) {

                validateTenancy(tenancyId);

                return OracleHeatWaveMapper.toResponseList(

                                repository
                                                .findByTenancyIdAndCompartmentIdOrderByDisplayNameAsc(
                                                                tenancyId,
                                                                compartmentId));
        }

        // ==================================================
        // GET BY REGION
        // ==================================================

        public List<OracleHeatWaveResponse> getByRegion(
                        String tenancyId,
                        String region) {

                validateTenancy(tenancyId);

                return OracleHeatWaveMapper.toResponseList(

                                repository
                                                .findByTenancyIdAndRegionOrderByDisplayNameAsc(
                                                                tenancyId,
                                                                region));
        }

        // ==================================================
        // GET BY DATABASE ID
        // ==================================================

        public OracleHeatWaveResponse getById(Long id) {

                return repository.findById(id)

                                .map(OracleHeatWaveMapper::toResponse)

                                .orElseThrow(() -> notFound("DB system not found"));
        }

        // ==================================================
        // GET DB SYSTEM
        // ==================================================

        public OracleHeatWaveResponse getDbSystem(
                        String tenancyId,
                        String dbSystemId) {

                return OracleHeatWaveMapper.toResponse(
                                findEntity(tenancyId, dbSystemId));
        }

        // ==================================================
        // GET DETAILS
        // ==================================================

        public Map<String, Object> getDetails(
                        String tenancyId,
                        String dbSystemId) {

                return OracleHeatWaveMapper.toDetails(
                                findEntity(tenancyId, dbSystemId));
        }

        // ==================================================
        // GLOBAL SYNC
        // ==================================================

        public OracleHeatWaveSyncResponse syncAllTenancies() {

                SyncAccumulator accumulator = new SyncAccumulator();

                List<OracleTenancyEntity> tenancies = tenancyRepository.findAllByOrderByAccountNameAsc();

                accumulator.totalTenancies = tenancies.size();

                for (OracleTenancyEntity tenancy : tenancies) {

                        synchronizeTenancy(
                                        tenancy.getTenancyId(),
                                        accumulator);
                }

                return accumulator.toResponse("GLOBAL");
        }

        // ==================================================
        // TENANCY SYNC
        // ==================================================

        public OracleHeatWaveSyncResponse syncTenancy(
                        String tenancyId) {

                validateTenancy(tenancyId);

                SyncAccumulator accumulator = new SyncAccumulator();

                accumulator.totalTenancies = 1;

                synchronizeTenancy(
                                tenancyId,
                                accumulator);

                return accumulator.toResponse("TENANCY");
        }

        // ==================================================
        // COMPARTMENT AND REGION SYNC
        // ==================================================

        public OracleHeatWaveSyncResponse syncScope(
                        String tenancyId,
                        String compartmentId,
                        String region) {

                validateTenancy(tenancyId);

                SyncAccumulator accumulator = new SyncAccumulator();

                accumulator.totalTenancies = 1;

                synchronizeScope(
                                tenancyId,
                                compartmentId,
                                region,
                                accumulator);

                return accumulator.toResponse("COMPARTMENT");
        }

        // ==================================================
        // DISCOVER REGIONS AND COMPARTMENTS
        // ==================================================

        private void synchronizeTenancy(
                        String tenancyId,
                        SyncAccumulator accumulator) {

                try {

                        OracleCredentials credentials = credentialService.getCredentials(tenancyId);

                        List<String> regions = tenancyApiClient
                                        .getSubscribedRegions(credentials)

                                        .stream()

                                        .filter(region -> "READY".equalsIgnoreCase(
                                                        region.status()))

                                        .map(region -> region.regionName())

                                        .filter(Objects::nonNull)

                                        .distinct()

                                        .toList();

                        if (regions.isEmpty()) {

                                throw new IllegalStateException(
                                                "No ready subscribed regions");
                        }

                        Set<String> compartments = new LinkedHashSet<>();

                        // Include root compartment

                        compartments.add(tenancyId);

                        for (Compartment compartment : compartmentApiClient.getAllCompartments(
                                        tenancyId)) {

                                if (compartment.getLifecycleState() == Compartment.LifecycleState.Active

                                                && !Boolean.FALSE.equals(
                                                                compartment.getIsAccessible())) {

                                        compartments.add(
                                                        compartment.getId());
                                }
                        }

                        for (String region : regions) {

                                for (String compartmentId : compartments) {

                                        synchronizeScope(
                                                        tenancyId,
                                                        compartmentId,
                                                        region,
                                                        accumulator);
                                }
                        }

                } catch (Exception exception) {

                        accumulator.failures.add(

                                        new OracleHeatWaveSyncResponse.SyncFailure(

                                                        tenancyId,

                                                        null,

                                                        null,

                                                        safeError(exception)));
                }
        }

        // ==================================================
        // SYNCHRONIZE SCOPE
        // ==================================================

        private void synchronizeScope(
                        String tenancyId,
                        String compartmentId,
                        String region,
                        SyncAccumulator accumulator) {

                accumulator.totalScopes++;

                try {

                        List<DbSystem> remoteSystems = heatWaveApiClient.getDbSystems(
                                        tenancyId,
                                        compartmentId,
                                        region);

                        List<OracleHeatWaveEntity> entities = remoteSystems.stream()

                                        .map(db -> OracleHeatWaveMapper.toEntity(
                                                        tenancyId,
                                                        region,
                                                        db))

                                        .toList();

                        List<OracleHeatWaveEntity> saved = persistenceService.saveAll(
                                        tenancyId,
                                        entities);

                        for (OracleHeatWaveEntity entity : saved) {

                                accumulator.synchronizedIds.add(
                                                tenancyId + ":" + entity.getDbSystemId());
                        }

                        accumulator.successfulScopes++;

                } catch (Exception exception) {

                        accumulator.failedScopes++;

                        accumulator.failures.add(

                                        new OracleHeatWaveSyncResponse.SyncFailure(

                                                        tenancyId,

                                                        compartmentId,

                                                        region,

                                                        safeError(exception)));

                        log.warn(
                                        "HeatWave sync failed: tenancy={}, region={}, error={}",
                                        tenancyId,
                                        region,
                                        safeError(exception));
                }
        }

        // ==================================================
        // SINGLE DB SYSTEM SYNC
        // ==================================================

        public OracleHeatWaveResponse syncDbSystem(
                        String tenancyId,
                        String dbSystemId) {

                OracleHeatWaveEntity existing = findEntity(tenancyId, dbSystemId);

                DbSystem db = heatWaveApiClient.getDbSystem(

                                tenancyId,

                                existing.getRegion(),

                                dbSystemId);

                OracleHeatWaveEntity entity = OracleHeatWaveMapper.toEntity(

                                tenancyId,

                                existing.getRegion(),

                                db);

                return OracleHeatWaveMapper.toResponse(
                                persistenceService.upsert(entity));
        }

        // ==================================================
        // CREATE
        // ==================================================

        public OracleHeatWaveOperationResponse create(
                        String tenancyId,
                        OracleHeatWaveCreateRequest request,
                        String retryToken) {

                validateTenancy(tenancyId);

                if (retryToken == null
                                || retryToken.isBlank()
                                || retryToken.length() > 64) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Valid Idempotency-Key header is required");
                }

                return heatWaveApiClient.createDbSystem(
                                tenancyId,
                                request,
                                retryToken);
        }

        // ==================================================
        // UPDATE
        // ==================================================

        public OracleHeatWaveOperationResponse update(
                        String tenancyId,
                        String dbSystemId,
                        OracleHeatWaveUpdateRequest request) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                if (request.displayName() == null
                                && request.description() == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "No update fields supplied");
                }

                return heatWaveApiClient.updateDbSystem(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId,

                                request);
        }

        // ==================================================
        // LIFECYCLE
        // ==================================================

        public OracleHeatWaveOperationResponse executeAction(
                        String tenancyId,
                        String dbSystemId,
                        String action) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                return heatWaveApiClient.executeAction(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId,

                                action.toUpperCase(Locale.ROOT));
        }

        // ==================================================
        // DELETE
        // ==================================================

        public OracleHeatWaveOperationResponse delete(
                        String tenancyId,
                        String dbSystemId) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                return heatWaveApiClient.deleteDbSystem(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId);
        }

        // ==================================================
        // GET CLUSTER
        // ==================================================

        public OracleHeatWaveClusterResponse getCluster(
                        String tenancyId,
                        String dbSystemId) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                HeatWaveCluster cluster = heatWaveApiClient.getCluster(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId);

                return OracleHeatWaveClusterMapper.toResponse(
                                cluster);
        }

        // ==================================================
        // ADD CLUSTER
        // ==================================================

        public OracleHeatWaveOperationResponse addCluster(
                        String tenancyId,
                        String dbSystemId,
                        OracleHeatWaveClusterRequest request) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                return heatWaveApiClient.addCluster(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId,

                                request);
        }

        // ==================================================
        // RESIZE CLUSTER
        // ==================================================

        public OracleHeatWaveOperationResponse resizeCluster(
                        String tenancyId,
                        String dbSystemId,
                        Integer clusterSize) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                if (clusterSize == null || clusterSize < 1) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Cluster size must be positive");
                }

                return heatWaveApiClient.resizeCluster(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId,

                                clusterSize);
        }

        // ==================================================
        // DELETE CLUSTER
        // ==================================================

        public OracleHeatWaveOperationResponse deleteCluster(
                        String tenancyId,
                        String dbSystemId) {

                OracleHeatWaveEntity entity = findEntity(tenancyId, dbSystemId);

                return heatWaveApiClient.deleteCluster(

                                tenancyId,

                                entity.getRegion(),

                                dbSystemId);
        }

        // ==================================================
        // HELPERS
        // ==================================================

        private OracleHeatWaveEntity findEntity(
                        String tenancyId,
                        String dbSystemId) {

                return repository.findByTenancyIdAndDbSystemId(
                                tenancyId,
                                dbSystemId)

                                .orElseThrow(() -> notFound("DB system not found"));
        }

        private void validateTenancy(String tenancyId) {

                if (!tenancyRepository.existsByTenancyId(tenancyId)) {

                        throw notFound("Oracle tenancy not found");
                }
        }

        private ResponseStatusException notFound(
                        String message) {

                return new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                message);
        }

        private String safeError(Exception exception) {

                if (exception instanceof BmcException bmc) {

                        return "OCI HTTP " + bmc.getStatusCode()
                                        + ", code=" + bmc.getServiceCode()
                                        + ", requestId=" + bmc.getOpcRequestId();
                }

                return exception.getClass().getSimpleName();
        }

        // ==================================================
        // SYNC ACCUMULATOR
        // ==================================================

        private static class SyncAccumulator {

                private final OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC);

                private int totalTenancies;

                private int totalScopes;

                private int successfulScopes;

                private int failedScopes;

                private final Set<String> synchronizedIds = new HashSet<>();

                private final List<OracleHeatWaveSyncResponse.SyncFailure> failures = new ArrayList<>();

                private OracleHeatWaveSyncResponse toResponse(
                                String scope) {

                        String status;

                        if (totalTenancies == 0) {

                                status = "EMPTY";

                        } else if (failures.isEmpty()) {

                                status = "SUCCESS";

                        } else if (successfulScopes > 0) {

                                status = "PARTIAL_SUCCESS";

                        } else {

                                status = "FAILED";
                        }

                        return new OracleHeatWaveSyncResponse(

                                        scope,

                                        status,

                                        totalTenancies,

                                        totalScopes,

                                        successfulScopes,

                                        failedScopes,

                                        synchronizedIds.size(),

                                        startedAt,

                                        OffsetDateTime.now(ZoneOffset.UTC),

                                        List.copyOf(failures));
                }
        }
}