package com.kamalkavin96.backend.mongodb.atlas.cluster.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record AtlasClusterResponse(

        UUID id,
        UUID accountId,
        UUID organizationId,
        UUID projectId,

        String clusterId,
        String clusterName,
        String clusterType,

        AtlasDeploymentType deploymentType,

        String providerName,
        String regionName,
        String instanceSize,

        String mongoDbVersion,
        String mongoDbMajorVersion,

        String stateName,

        Boolean paused,
        Boolean terminationProtectionEnabled,
        Boolean backupEnabled,
        Boolean pitEnabled,

        Double diskSizeGb,

        String standardConnectionString,
        String srvConnectionString,

        List<Map<String, Object>> replicationSpecs,

        Map<String, Object> autoScaling,
        Map<String, Object> metadata,

        Instant atlasCreatedAt,

        AtlasResourceStatus resourceStatus,
        AtlasSyncStatus syncStatus,

        String syncError,
        Instant syncedAt,

        Instant createdAt,
        Instant updatedAt

) {
}