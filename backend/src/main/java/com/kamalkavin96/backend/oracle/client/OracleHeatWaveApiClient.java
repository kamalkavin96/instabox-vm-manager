package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.services.OracleCredentialService;

import com.kamalkavin96.backend.oracle.dto.request.heatwave.*;
import com.kamalkavin96.backend.oracle.dto.response.heatwave.OracleHeatWaveOperationResponse;

import com.oracle.bmc.Region;
import com.oracle.bmc.ClientConfiguration;

import com.oracle.bmc.mysql.DbSystemClient;
import com.oracle.bmc.mysql.model.*;
import com.oracle.bmc.mysql.requests.*;
import com.oracle.bmc.mysql.responses.*;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Component
@RequiredArgsConstructor
public class OracleHeatWaveApiClient {

        private final OracleCredentialService credentialService;

        private DbSystemClient createClient(
                        String tenancyId,
                        String region) {

                return DbSystemClient.builder()

                                .configuration(
                                                ClientConfiguration.builder()
                                                                .connectionTimeoutMillis(10_000)
                                                                .readTimeoutMillis(60_000)
                                                                .build())

                                .region(Region.fromRegionId(region))

                                .build(
                                                credentialService
                                                                .getAuthenticationProvider(tenancyId));
        }

        // ==================================================
        // LIST DB SYSTEMS
        // ==================================================

        public List<DbSystem> getDbSystems(
                        String tenancyId,
                        String compartmentId,
                        String region) {

                List<DbSystem> systems = new ArrayList<>();

                Set<String> seenPages = new HashSet<>();

                String page = null;

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        do {

                                ListDbSystemsResponse response = client.listDbSystems(

                                                ListDbSystemsRequest.builder()
                                                                .compartmentId(compartmentId)
                                                                .limit(100)
                                                                .page(page)
                                                                .build());

                                for (DbSystemSummary summary : response.getItems()) {

                                        DbSystem db = client.getDbSystem(

                                                        GetDbSystemRequest.builder()
                                                                        .dbSystemId(summary.getId())
                                                                        .build()

                                        ).getDbSystem();

                                        systems.add(db);
                                }

                                page = response.getOpcNextPage();

                                if (page != null && !seenPages.add(page)) {

                                        throw new IllegalStateException(
                                                        "Repeated OCI pagination token");
                                }

                        } while (page != null && !page.isBlank());
                }

                return systems;
        }

        // ==================================================
        // GET DB SYSTEM
        // ==================================================

        public DbSystem getDbSystem(
                        String tenancyId,
                        String region,
                        String dbSystemId) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        return client.getDbSystem(

                                        GetDbSystemRequest.builder()
                                                        .dbSystemId(dbSystemId)
                                                        .build()

                        ).getDbSystem();
                }
        }

        // ==================================================
        // CREATE DB SYSTEM
        // ==================================================

        public OracleHeatWaveOperationResponse createDbSystem(
                        String tenancyId,
                        OracleHeatWaveCreateRequest request,
                        String retryToken) {

                try (DbSystemClient client = createClient(tenancyId, request.region())) {

                        var builder = CreateDbSystemDetails.builder()

                                        .compartmentId(request.compartmentId())

                                        .displayName(request.displayName())

                                        .description(request.description())

                                        .availabilityDomain(
                                                        request.availabilityDomain())

                                        .faultDomain(request.faultDomain())

                                        .shapeName(request.shapeName())

                                        .subnetId(request.subnetId())

                                        .adminUsername(request.adminUsername())

                                        .adminPassword(request.adminPassword())

                                        .dataStorageSizeInGBs(
                                                        request.dataStorageSizeInGBs())

                                        .hostnameLabel(request.hostnameLabel())

                                        .isHighlyAvailable(
                                                        Boolean.TRUE.equals(
                                                                        request.highlyAvailable()))

                                        .backupPolicy(
                                                        CreateBackupPolicyDetails.builder()
                                                                        .isEnabled(
                                                                                        Boolean.TRUE.equals(
                                                                                                        request.backupEnabled()))
                                                                        .build());

                        if (request.configurationId() != null) {

                                builder.configurationId(
                                                request.configurationId());
                        }

                        if (request.mysqlVersion() != null) {

                                builder.mysqlVersion(
                                                request.mysqlVersion());
                        }

                        CreateDbSystemResponse response = client.createDbSystem(

                                        CreateDbSystemRequest.builder()

                                                        .createDbSystemDetails(
                                                                        builder.build())

                                                        .opcRetryToken(retryToken)

                                                        .build());

                        return operation(
                                        "CREATE",
                                        response.getDbSystem() == null
                                                        ? null
                                                        : response.getDbSystem().getId(),
                                        response.getOpcWorkRequestId());
                }
        }

        // ==================================================
        // UPDATE DB SYSTEM
        // ==================================================

        public OracleHeatWaveOperationResponse updateDbSystem(
                        String tenancyId,
                        String region,
                        String dbSystemId,
                        OracleHeatWaveUpdateRequest request) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        GetDbSystemResponse existing = client.getDbSystem(

                                        GetDbSystemRequest.builder()
                                                        .dbSystemId(dbSystemId)
                                                        .build());

                        var builder = UpdateDbSystemDetails.builder();

                        if (request.displayName() != null) {

                                builder.displayName(
                                                request.displayName());
                        }

                        if (request.description() != null) {

                                builder.description(
                                                request.description());
                        }

                        UpdateDbSystemResponse response = client.updateDbSystem(

                                        UpdateDbSystemRequest.builder()

                                                        .dbSystemId(dbSystemId)

                                                        .ifMatch(existing.getEtag())

                                                        .updateDbSystemDetails(
                                                                        builder.build())

                                                        .build());

                        return operation(
                                        "UPDATE",
                                        dbSystemId,
                                        response.getOpcWorkRequestId());
                }
        }

        // ==================================================
        // START / STOP / RESTART
        // ==================================================

        public OracleHeatWaveOperationResponse executeAction(
                        String tenancyId,
                        String region,
                        String dbSystemId,
                        String action) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        String workRequestId = switch (action) {

                                case "START" -> client.startDbSystem(

                                                StartDbSystemRequest.builder()
                                                                .dbSystemId(dbSystemId)
                                                                .build()

                                        ).getOpcWorkRequestId();

                                case "STOP" -> client.stopDbSystem(

                                                StopDbSystemRequest.builder()

                                                                .dbSystemId(dbSystemId)

                                                                .stopDbSystemDetails(
                                                                                StopDbSystemDetails.builder()
                                                                                                .build())

                                                                .build()

                                        ).getOpcWorkRequestId();

                                case "RESTART" -> client.restartDbSystem(

                                                RestartDbSystemRequest.builder()

                                                                .dbSystemId(dbSystemId)

                                                                .restartDbSystemDetails(
                                                                                RestartDbSystemDetails.builder()
                                                                                                .build())

                                                                .build()

                                        ).getOpcWorkRequestId();

                                default -> throw new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "Unsupported DB system action");
                        };

                        return operation(
                                        action,
                                        dbSystemId,
                                        workRequestId);
                }
        }

        // ==================================================
        // DELETE DB SYSTEM
        // ==================================================

        public OracleHeatWaveOperationResponse deleteDbSystem(
                        String tenancyId,
                        String region,
                        String dbSystemId) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        GetDbSystemResponse existing = client.getDbSystem(

                                        GetDbSystemRequest.builder()
                                                        .dbSystemId(dbSystemId)
                                                        .build());

                        DeleteDbSystemResponse response = client.deleteDbSystem(

                                        DeleteDbSystemRequest.builder()

                                                        .dbSystemId(dbSystemId)

                                                        .ifMatch(existing.getEtag())

                                                        .build());

                        return operation(
                                        "DELETE",
                                        dbSystemId,
                                        response.getOpcWorkRequestId());
                }
        }

        // ==================================================
        // GET HEATWAVE CLUSTER
        // ==================================================

        public HeatWaveCluster getCluster(
                        String tenancyId,
                        String region,
                        String dbSystemId) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        return client.getHeatWaveCluster(

                                        GetHeatWaveClusterRequest.builder()

                                                        .dbSystemId(dbSystemId)

                                                        .build()

                        ).getHeatWaveCluster();
                }
        }

        // ==================================================
        // ADD HEATWAVE CLUSTER
        // ==================================================

        public OracleHeatWaveOperationResponse addCluster(
                        String tenancyId,
                        String region,
                        String dbSystemId,
                        OracleHeatWaveClusterRequest request) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        AddHeatWaveClusterResponse response = client.addHeatWaveCluster(

                                        AddHeatWaveClusterRequest.builder()

                                                        .dbSystemId(dbSystemId)

                                                        .addHeatWaveClusterDetails(

                                                                        AddHeatWaveClusterDetails.builder()

                                                                                        .shapeName(
                                                                                                        request.shapeName())

                                                                                        .clusterSize(
                                                                                                        request.clusterSize())

                                                                                        .build())

                                                        .build());

                        return operation(
                                        "ADD_CLUSTER",
                                        dbSystemId,
                                        response.getOpcWorkRequestId());
                }
        }

        // ==================================================
        // RESIZE HEATWAVE CLUSTER
        // ==================================================

        public OracleHeatWaveOperationResponse resizeCluster(
                        String tenancyId,
                        String region,
                        String dbSystemId,
                        Integer clusterSize) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        UpdateHeatWaveClusterResponse response = client.updateHeatWaveCluster(

                                        UpdateHeatWaveClusterRequest.builder()

                                                        .dbSystemId(dbSystemId)

                                                        .updateHeatWaveClusterDetails(

                                                                        UpdateHeatWaveClusterDetails.builder()

                                                                                        .clusterSize(clusterSize)

                                                                                        .build())

                                                        .build());

                        return operation(
                                        "RESIZE_CLUSTER",
                                        dbSystemId,
                                        response.getOpcWorkRequestId());
                }
        }

        // ==================================================
        // DELETE HEATWAVE CLUSTER
        // ==================================================

        public OracleHeatWaveOperationResponse deleteCluster(
                        String tenancyId,
                        String region,
                        String dbSystemId) {

                try (DbSystemClient client = createClient(tenancyId, region)) {

                        DeleteHeatWaveClusterResponse response = client.deleteHeatWaveCluster(

                                        DeleteHeatWaveClusterRequest.builder()

                                                        .dbSystemId(dbSystemId)

                                                        .build());

                        return operation(
                                        "DELETE_CLUSTER",
                                        dbSystemId,
                                        response.getOpcWorkRequestId());
                }
        }

        // ==================================================
        // OPERATION RESPONSE
        // ==================================================

        private OracleHeatWaveOperationResponse operation(
                        String operation,
                        String dbSystemId,
                        String workRequestId) {

                return new OracleHeatWaveOperationResponse(

                                operation,

                                "ACCEPTED",

                                dbSystemId,

                                workRequestId,

                                OffsetDateTime.now(ZoneOffset.UTC));
        }
}