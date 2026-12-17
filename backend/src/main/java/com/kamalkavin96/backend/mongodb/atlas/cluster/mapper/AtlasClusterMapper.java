package com.kamalkavin96.backend.mongodb.atlas.cluster.mapper;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasClusterResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasConnectionStringsResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasDeploymentResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasFlexClusterResponse;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.mongodb.ConnectionString;

import org.springframework.stereotype.Component;

import java.time.Instant;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class AtlasClusterMapper {

        // ==================================================
        // UPDATE CLUSTER ENTITY
        // ==================================================

        public void updateEntity(

                        AtlasClusterEntity entity,

                        AtlasDeploymentResponse deployment) {

                entity.setClusterId(
                                deployment.id());

                entity.setClusterName(
                                deployment.name());

                entity.setDeploymentType(
                                deployment.deploymentType());

                entity.setStateName(
                                deployment.stateName());

                entity.setMongoDbVersion(
                                deployment.mongoDbVersion());

                if (deployment.isFlex()) {

                        mapFlexCluster(

                                        entity,

                                        deployment.flexCluster());

                } else {

                        mapStandardCluster(

                                        entity,

                                        deployment.standardCluster());
                }

                mapConnectionStrings(

                                entity,

                                deployment.connectionStrings());

                entity.setResourceStatus(
                                AtlasResourceStatus.ACTIVE);

                entity.setSyncStatus(
                                AtlasSyncStatus.SUCCESS);

                entity.setSyncError(null);

                entity.setSyncedAt(
                                Instant.now());
        }

        // ==================================================
        // MAP STANDARD CLUSTER
        // ==================================================

        private void mapStandardCluster(

                        AtlasClusterEntity entity,

                        AtlasClusterResponse cluster) {

                entity.setClusterType(
                                cluster.clusterType());

                entity.setMongoDbMajorVersion(
                                cluster.mongoDbMajorVersion());

                entity.setPaused(
                                cluster.paused());

                entity.setBackupEnabled(
                                cluster.backupEnabled());

                entity.setPitEnabled(
                                cluster.pitEnabled());

                entity.setTerminationProtectionEnabled(
                                cluster.terminationProtectionEnabled());

                entity.setAtlasCreatedAt(
                                cluster.createDate());

                entity.setReplicationSpecs(
                                cluster.replicationSpecs());

                List<Map<String, Object>> effectiveSpecs = cluster.effectiveReplicationSpecs();

                if (effectiveSpecs == null
                                || effectiveSpecs.isEmpty()) {

                        effectiveSpecs = cluster.replicationSpecs();
                }

                mapDeploymentSummary(

                                entity,

                                effectiveSpecs,

                                cluster.diskSizeGb());

                entity.setAutoScaling(

                                extractAutoScaling(
                                                cluster.replicationSpecs(),
                                                cluster.autoScaling()));

                entity.setMetadata(
                                createStandardMetadata(cluster));
        }

        // ==================================================
        // MAP FLEX CLUSTER
        // ==================================================

        private void mapFlexCluster(

                        AtlasClusterEntity entity,

                        AtlasFlexClusterResponse cluster) {

                entity.setClusterType(

                                cluster.clusterType() != null

                                                ? cluster.clusterType()

                                                : "REPLICASET");

                entity.setInstanceSize("FLEX");

                entity.setMongoDbMajorVersion(

                                extractMajorVersion(
                                                cluster.mongoDbVersion()));

                entity.setPaused(null);

                entity.setPitEnabled(null);

                entity.setTerminationProtectionEnabled(
                                cluster.terminationProtectionEnabled());

                entity.setAtlasCreatedAt(
                                cluster.createDate());

                // Clear standard-cluster-only configuration.

                entity.setReplicationSpecs(null);

                entity.setAutoScaling(null);

                entity.setProviderName(null);

                entity.setRegionName(null);

                entity.setDiskSizeGb(null);

                AtlasFlexClusterResponse.ProviderSettings provider = cluster.providerSettings();

                if (provider != null) {

                        String cloudProvider = provider.backingProviderName();

                        if (cloudProvider == null

                                        && !"FLEX".equals(
                                                        provider.providerName())) {

                                cloudProvider = provider.providerName();
                        }

                        entity.setProviderName(
                                        cloudProvider);

                        entity.setRegionName(
                                        provider.regionName());

                        entity.setDiskSizeGb(
                                        provider.diskSizeGb());
                }

                entity.setBackupEnabled(

                                cluster.backupSettings() == null

                                                ? null

                                                : cluster.backupSettings().enabled());

                entity.setMetadata(
                                createFlexMetadata(cluster));
        }

        // ==================================================
        // MAP DEPLOYMENT SUMMARY
        // ==================================================

        private void mapDeploymentSummary(

                        AtlasClusterEntity entity,

                        List<Map<String, Object>> replicationSpecs,

                        Double reportedDiskSize) {

                Set<String> providers = new HashSet<>();

                Set<String> regions = new HashSet<>();

                Set<String> instanceSizes = new HashSet<>();

                Set<Double> diskSizes = new HashSet<>();

                if (replicationSpecs != null) {

                        for (Map<String, Object> replicationSpec : replicationSpecs) {

                                if (replicationSpec == null) {
                                        continue;
                                }

                                Object regionConfigs = replicationSpec.get("regionConfigs");

                                if (!(regionConfigs instanceof List<?> configs)) {
                                        continue;
                                }

                                for (Object configObject : configs) {

                                        if (!(configObject instanceof Map<?, ?> config)) {
                                                continue;
                                        }

                                        String provider = asString(
                                                        config.get("providerName"));

                                        String backingProvider = asString(
                                                        config.get("backingProviderName"));

                                        if (backingProvider != null) {

                                                provider = backingProvider;
                                        }

                                        addString(providers, provider);

                                        addString(
                                                        regions,
                                                        config.get("regionName"));

                                        collectHardware(

                                                        config.get("electableSpecs"),

                                                        instanceSizes,

                                                        diskSizes);

                                        collectHardware(

                                                        config.get("readOnlySpecs"),

                                                        instanceSizes,

                                                        diskSizes);

                                        collectHardware(

                                                        config.get("analyticsSpecs"),

                                                        instanceSizes,

                                                        diskSizes);
                                }
                        }
                }

                entity.setProviderName(
                                singleValue(providers));

                entity.setRegionName(
                                singleValue(regions));

                entity.setInstanceSize(
                                singleValue(instanceSizes));

                Double diskSize;

                if (diskSizes.isEmpty()) {

                        diskSize = reportedDiskSize;

                } else {

                        diskSize = singleValue(diskSizes);
                }

                entity.setDiskSizeGb(diskSize);
        }

        // ==================================================
        // COLLECT HARDWARE INFORMATION
        // ==================================================

        private void collectHardware(

                        Object hardwareObject,

                        Set<String> instanceSizes,

                        Set<Double> diskSizes) {

                if (!(hardwareObject instanceof Map<?, ?> hardware)) {

                        return;
                }

                Object nodeCount = hardware.get("nodeCount");

                if (nodeCount instanceof Number count

                                && count.intValue() == 0) {

                        return;
                }

                addString(

                                instanceSizes,

                                hardware.get("instanceSize"));

                Object diskSize = hardware.get("diskSizeGB");

                if (diskSize instanceof Number number) {

                        double value = number.doubleValue();

                        if (Double.isFinite(value) && value >= 0) {

                                diskSizes.add(value);
                        }
                }
        }

        // ==================================================
        // EXTRACT AUTO SCALING
        // ==================================================

        private Map<String, Object> extractAutoScaling(

                        List<Map<String, Object>> replicationSpecs,

                        Map<String, Object> clusterAutoScaling) {

                Map<String, Object> result = new LinkedHashMap<>();

                putIfNotNull(

                                result,

                                "cluster",

                                clusterAutoScaling);

                List<Map<String, Object>> regionalSettings = new ArrayList<>();

                if (replicationSpecs != null) {

                        for (Map<String, Object> spec : replicationSpecs) {

                                if (spec == null) {
                                        continue;
                                }

                                Object regionConfigs = spec.get("regionConfigs");

                                if (!(regionConfigs instanceof List<?> configs)) {
                                        continue;
                                }

                                for (Object configObject : configs) {

                                        if (!(configObject instanceof Map<?, ?> config)) {
                                                continue;
                                        }

                                        Object autoScaling = config.get("autoScaling");

                                        Object analyticsAutoScaling = config.get("analyticsAutoScaling");

                                        if (autoScaling == null
                                                        && analyticsAutoScaling == null) {

                                                continue;
                                        }

                                        Map<String, Object> regional = new LinkedHashMap<>();

                                        putIfNotNull(
                                                        regional,
                                                        "replicationSpecId",
                                                        spec.get("id"));

                                        putIfNotNull(
                                                        regional,
                                                        "providerName",
                                                        config.get("providerName"));

                                        putIfNotNull(
                                                        regional,
                                                        "regionName",
                                                        config.get("regionName"));

                                        putIfNotNull(
                                                        regional,
                                                        "autoScaling",
                                                        autoScaling);

                                        putIfNotNull(
                                                        regional,
                                                        "analyticsAutoScaling",
                                                        analyticsAutoScaling);

                                        regionalSettings.add(regional);
                                }
                        }
                }

                if (!regionalSettings.isEmpty()) {

                        result.put(
                                        "regions",
                                        regionalSettings);
                }

                return result.isEmpty()

                                ? null

                                : result;
        }

        // ==================================================
        // MAP CONNECTION STRINGS
        // ==================================================

        private void mapConnectionStrings(

                        AtlasClusterEntity entity,

                        AtlasConnectionStringsResponse connectionStrings) {

                if (connectionStrings == null) {

                        entity.setStandardConnectionString(null);

                        entity.setSrvConnectionString(null);

                        return;
                }

                entity.setStandardConnectionString(

                                sanitizeConnectionString(
                                                connectionStrings.standard(),
                                                "mongodb://"));

                entity.setSrvConnectionString(

                                sanitizeConnectionString(
                                                connectionStrings.standardSrv(),
                                                "mongodb+srv://"));
        }

        // ==================================================
        // VALIDATE CREDENTIAL-FREE CONNECTION STRING
        // ==================================================

        private String sanitizeConnectionString(

                        String value,

                        String expectedPrefix) {

                if (value == null || value.isBlank()) {

                        return null;
                }

                if (!value.startsWith(expectedPrefix)) {

                        return null;
                }

                try {

                        ConnectionString parsed = new ConnectionString(value);

                        // Never store embedded database credentials.

                        if (parsed.getCredential() != null) {

                                return null;
                        }

                        String address = value.substring(
                                        expectedPrefix.length());

                        int end = address.length();

                        int slash = address.indexOf('/');

                        int query = address.indexOf('?');

                        if (slash >= 0) {

                                end = Math.min(end, slash);
                        }

                        if (query >= 0) {

                                end = Math.min(end, query);
                        }

                        String hosts = address.substring(0, end);

                        if (hosts.isBlank()

                                        || hosts.contains("@")

                                        || hosts.contains("%")

                                        || hosts.contains("\\")) {

                                return null;
                        }

                        // Persist only the validated address.
                        // Query parameters may contain sensitive options.

                        return expectedPrefix + hosts + "/";

                } catch (IllegalArgumentException exception) {

                        return null;
                }
        }

        // ==================================================
        // STANDARD CLUSTER METADATA
        // ==================================================

        private Map<String, Object> createStandardMetadata(
                        AtlasClusterResponse cluster) {

                Map<String, Object> metadata = new LinkedHashMap<>();

                putIfNotNull(
                                metadata,
                                "encryptionAtRestProvider",
                                cluster.encryptionAtRestProvider());

                putIfNotNull(
                                metadata,
                                "rootCertType",
                                cluster.rootCertType());

                putIfNotNull(
                                metadata,
                                "versionReleaseSystem",
                                cluster.versionReleaseSystem());

                putIfNotNull(
                                metadata,
                                "configServerManagementMode",
                                cluster.configServerManagementMode());

                putIfNotNull(
                                metadata,
                                "configServerType",
                                cluster.configServerType());

                putIfNotNull(
                                metadata,
                                "replicaSetScalingStrategy",
                                cluster.replicaSetScalingStrategy());

                putIfNotNull(
                                metadata,
                                "globalClusterSelfManagedSharding",
                                cluster.globalClusterSelfManagedSharding());

                putIfNotNull(
                                metadata,
                                "tags",
                                cluster.tags());

                putIfNotNull(
                                metadata,
                                "labels",
                                cluster.labels());

                putIfNotNull(
                                metadata,
                                "effectiveReplicationSpecs",
                                cluster.effectiveReplicationSpecs());

                return metadata;
        }

        // ==================================================
        // FLEX CLUSTER METADATA
        // ==================================================

        private Map<String, Object> createFlexMetadata(
                        AtlasFlexClusterResponse cluster) {

                Map<String, Object> metadata = new LinkedHashMap<>();

                putIfNotNull(
                                metadata,
                                "databaseEdition",
                                cluster.databaseEdition());

                putIfNotNull(
                                metadata,
                                "versionReleaseSystem",
                                cluster.versionReleaseSystem());

                putIfNotNull(
                                metadata,
                                "providerSettings",
                                cluster.providerSettings());

                putIfNotNull(
                                metadata,
                                "backupSettings",
                                cluster.backupSettings());

                putIfNotNull(
                                metadata,
                                "tags",
                                cluster.tags());

                return metadata;
        }

        // ==================================================
        // COMMON HELPERS
        // ==================================================

        private String extractMajorVersion(String version) {

                if (version == null || version.isBlank()) {

                        return null;
                }

                String[] parts = version.split("\\.");

                if (parts.length < 2) {

                        return version;
                }

                return parts[0] + "." + parts[1];
        }

        private String asString(Object value) {

                if (value instanceof String text
                                && !text.isBlank()) {

                        return text;
                }

                return null;
        }

        private void addString(

                        Set<String> values,

                        Object value) {

                String text = asString(value);

                if (text != null) {

                        values.add(text);
                }
        }

        private <T> T singleValue(Set<T> values) {

                return values.size() == 1

                                ? values.iterator().next()

                                : null;
        }

        private void putIfNotNull(

                        Map<String, Object> target,

                        String key,

                        Object value) {

                if (value != null) {

                        target.put(key, value);
                }
        }

        // ==================================================
        // CONVERT ENTITY TO RESPONSE
        // ==================================================

        public com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterResponse toResponse(
                        AtlasClusterEntity entity) {

                return new com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterResponse(

                                entity.getId(),
                                entity.getAccountId(),
                                entity.getOrganizationId(),
                                entity.getProjectId(),

                                entity.getClusterId(),
                                entity.getClusterName(),
                                entity.getClusterType(),

                                entity.getDeploymentType(),

                                entity.getProviderName(),
                                entity.getRegionName(),
                                entity.getInstanceSize(),

                                entity.getMongoDbVersion(),
                                entity.getMongoDbMajorVersion(),

                                entity.getStateName(),

                                entity.getPaused(),
                                entity.getTerminationProtectionEnabled(),
                                entity.getBackupEnabled(),
                                entity.getPitEnabled(),

                                entity.getDiskSizeGb(),

                                entity.getStandardConnectionString(),
                                entity.getSrvConnectionString(),

                                entity.getReplicationSpecs(),

                                entity.getAutoScaling(),
                                entity.getMetadata(),

                                entity.getAtlasCreatedAt(),

                                entity.getResourceStatus(),
                                entity.getSyncStatus(),

                                entity.getSyncError(),
                                entity.getSyncedAt(),

                                entity.getCreatedAt(),
                                entity.getUpdatedAt());
        }
}