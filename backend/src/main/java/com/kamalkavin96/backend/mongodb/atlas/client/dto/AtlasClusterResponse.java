package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.mongodb.atlas.client.converter.AtlasLabelsConverter;

import tools.jackson.databind.annotation.JsonDeserialize;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasClusterResponse(

        // Identification
        String id,
        String groupId,
        String name,
        String clusterType,

        // MongoDB Version
        @JsonProperty("mongoDBVersion")
        String mongoDbVersion,

        @JsonProperty("mongoDBMajorVersion")
        String mongoDbMajorVersion,

        // Cluster State
        String stateName,
        Boolean paused,
        Boolean terminationProtectionEnabled,

        // Backup Configuration
        Boolean backupEnabled,
        Boolean pitEnabled,

        // Storage
        @JsonProperty("diskSizeGB")
        Double diskSizeGb,

        // Replication Configuration
        List<Map<String, Object>> replicationSpecs,
        List<Map<String, Object>> effectiveReplicationSpecs,

        // Auto Scaling
        Map<String, Object> autoScaling,

        // Connection Strings
        AtlasConnectionStringsResponse connectionStrings,

        // Advanced Configuration
        Map<String, Object> advancedConfiguration,
        Map<String, Object> biConnector,

        // Additional Configuration
        Boolean encryptionAtRestProviderEnabled,
        String encryptionAtRestProvider,
        String rootCertType,
        String versionReleaseSystem,
        String configServerManagementMode,
        String configServerType,
        String replicaSetScalingStrategy,
        Boolean globalClusterSelfManagedSharding,

        // Resource Tags
        List<Tag> tags,

        @JsonDeserialize(converter = AtlasLabelsConverter.class)
        Map<String, String> labels,

        // Timestamps
        Instant createDate,

        // Related Resources
        List<AtlasLinkResponse> links

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Tag(
            String key,
            String value
    ) {}

    public boolean isPaused() {
        return Boolean.TRUE.equals(paused);
    }

    public boolean isBackupEnabled() {
        return Boolean.TRUE.equals(backupEnabled);
    }

    public boolean isTerminationProtectionEnabled() {
        return Boolean.TRUE.equals(terminationProtectionEnabled);
    }

    public boolean isPointInTimeRecoveryEnabled() {
        return Boolean.TRUE.equals(pitEnabled);
    }

    @Override
    public String toString() {
        return "AtlasClusterResponse{"
                + "id=" + id
                + ", groupId=" + groupId
                + ", name=" + name
                + ", clusterType=" + clusterType
                + ", stateName=" + stateName
                + '}';
    }
}