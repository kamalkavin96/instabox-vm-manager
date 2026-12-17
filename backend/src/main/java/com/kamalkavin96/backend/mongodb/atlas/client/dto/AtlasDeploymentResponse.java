package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

public record AtlasDeploymentResponse(

        AtlasDeploymentType deploymentType,

        AtlasClusterResponse standardCluster,

        AtlasFlexClusterResponse flexCluster

) {

    public AtlasDeploymentResponse {

        Objects.requireNonNull(
                deploymentType,
                "Deployment type is required");

        if ((standardCluster == null) == (flexCluster == null)) {

            throw new IllegalArgumentException(
                    "Exactly one cluster response is required");
        }

        if ((deploymentType == AtlasDeploymentType.FLEX) != (flexCluster != null)) {

            throw new IllegalArgumentException(
                    "Invalid deployment response type");
        }
    }

    // Create Standard Deployment

    public static AtlasDeploymentResponse fromStandard(
            AtlasClusterResponse cluster) {

        Objects.requireNonNull(cluster);

        return new AtlasDeploymentResponse(

                resolveStandardDeploymentType(cluster),

                cluster,

                null);
    }

    // Create Flex Deployment

    public static AtlasDeploymentResponse fromFlex(
            AtlasFlexClusterResponse cluster) {

        Objects.requireNonNull(cluster);

        return new AtlasDeploymentResponse(

                AtlasDeploymentType.FLEX,

                null,

                cluster);
    }

    // Common Identifier

    public String id() {

        return isFlex()

                ? flexCluster.id()

                : standardCluster.id();
    }

    // Common Project Identifier

    public String groupId() {

        return isFlex()

                ? flexCluster.groupId()

                : standardCluster.groupId();
    }

    // Common Cluster Name

    public String name() {

        return isFlex()

                ? flexCluster.name()

                : standardCluster.name();
    }

    // Common Cluster State

    public String stateName() {

        return isFlex()

                ? flexCluster.stateName()

                : standardCluster.stateName();
    }

    // Common MongoDB Version

    public String mongoDbVersion() {

        return isFlex()

                ? flexCluster.mongoDbVersion()

                : standardCluster.mongoDbVersion();
    }

    // Common Connection Strings

    public AtlasConnectionStringsResponse connectionStrings() {

        return isFlex()

                ? flexCluster.connectionStrings()

                : standardCluster.connectionStrings();
    }

    // Deployment Checks

    public boolean isFlex() {

        return deploymentType == AtlasDeploymentType.FLEX;
    }

    public boolean isFree() {

        return deploymentType == AtlasDeploymentType.FREE;
    }

    public boolean isDedicated() {

        return deploymentType == AtlasDeploymentType.DEDICATED;
    }

    // Resolve Standard Deployment Type

    private static AtlasDeploymentType resolveStandardDeploymentType(
            AtlasClusterResponse cluster) {

        List<Map<String, Object>> specs = cluster.effectiveReplicationSpecs();

        if (specs == null || specs.isEmpty()) {

            specs = cluster.replicationSpecs();
        }

        if (specs == null || specs.isEmpty()) {

            return AtlasDeploymentType.UNKNOWN;
        }

        Set<String> instanceSizes = new HashSet<>();

        for (Map<String, Object> replicationSpec : specs) {

            if (replicationSpec == null) {
                continue;
            }

            Object regionConfigs = replicationSpec.get("regionConfigs");

            if (!(regionConfigs instanceof List<?> regions)) {
                continue;
            }

            for (Object regionObject : regions) {

                if (!(regionObject instanceof Map<?, ?> region)) {
                    continue;
                }

                collectInstanceSize(
                        region.get("electableSpecs"),
                        instanceSizes);

                collectInstanceSize(
                        region.get("readOnlySpecs"),
                        instanceSizes);

                collectInstanceSize(
                        region.get("analyticsSpecs"),
                        instanceSizes);
            }
        }

        if (instanceSizes.isEmpty()) {

            return AtlasDeploymentType.UNKNOWN;
        }

        if (instanceSizes.equals(Set.of("M0"))) {

            return AtlasDeploymentType.FREE;
        }

        if (instanceSizes.stream().allMatch(
                size -> size.matches("M[1-9][0-9]+.*"))) {

            return AtlasDeploymentType.DEDICATED;
        }

        return AtlasDeploymentType.UNKNOWN;
    }

    private static void collectInstanceSize(

            Object specification,

            Set<String> instanceSizes) {

        if (!(specification instanceof Map<?, ?> specs)) {
            return;
        }

        Object nodeCount = specs.get("nodeCount");

        if (nodeCount instanceof Number count
                && count.intValue() == 0) {
            return;
        }

        Object instanceSize = specs.get("instanceSize");

        if (instanceSize instanceof String size
                && !size.isBlank()) {

            instanceSizes.add(size);
        }
    }

    @Override
    public String toString() {

        return "AtlasDeploymentResponse{"
                + "deploymentType=" + deploymentType
                + ", name=" + name()
                + ", groupId=" + groupId()
                + '}';
    }
}