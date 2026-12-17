package com.kamalkavin96.backend.mongodb.atlas.cluster.specification;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public final class AtlasClusterSpecification {

    private AtlasClusterSpecification() {
    }

    // ==================================================
    // PARENT SCOPE
    // ==================================================

    public static Specification<AtlasClusterEntity> scope(

            UUID accountId,
            UUID organizationId,
            UUID projectId,
            UUID clusterId) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            if (accountId != null) {

                predicates.add(
                        cb.equal(root.get("accountId"), accountId));
            }

            if (organizationId != null) {

                predicates.add(
                        cb.equal(root.get("organizationId"), organizationId));
            }

            if (projectId != null) {

                predicates.add(
                        cb.equal(root.get("projectId"), projectId));
            }

            if (clusterId != null) {

                predicates.add(
                        cb.equal(root.get("id"), clusterId));
            }

            return cb.and(
                    predicates.toArray(Predicate[]::new));
        };
    }

    // ==================================================
    // CLUSTER FILTERS
    // ==================================================

    public static Specification<AtlasClusterEntity> filter(

            UUID accountId,
            UUID organizationId,
            UUID projectId,

            String search,

            AtlasDeploymentType deploymentType,

            String providerName,
            String regionName,
            String instanceSize,
            String clusterType,
            String stateName,

            Boolean paused,
            Boolean backupEnabled,

            AtlasResourceStatus resourceStatus,
            AtlasSyncStatus syncStatus) {

        Specification<AtlasClusterEntity> filters = (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            // Search

            if (hasText(search)) {

                String value = "%"

                        + escapeLike(
                                search.trim()
                                        .toLowerCase(Locale.ROOT))

                        + "%";

                predicates.add(

                        cb.or(

                                cb.like(
                                        cb.lower(root.get("clusterName")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("clusterId")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("mongoDbVersion")),
                                        value,
                                        '\\')));
            }

            // Deployment type

            if (deploymentType != null) {

                predicates.add(
                        cb.equal(
                                root.get("deploymentType"),
                                deploymentType));
            }

            // Cloud provider

            if (hasText(providerName)) {

                predicates.add(
                        cb.equal(
                                cb.upper(root.get("providerName")),
                                normalize(providerName)));
            }

            // Region

            if (hasText(regionName)) {

                predicates.add(
                        cb.equal(
                                cb.upper(root.get("regionName")),
                                normalize(regionName)));
            }

            // Instance size

            if (hasText(instanceSize)) {

                predicates.add(
                        cb.equal(
                                cb.upper(root.get("instanceSize")),
                                normalize(instanceSize)));
            }

            // Cluster type

            if (hasText(clusterType)) {

                predicates.add(
                        cb.equal(
                                cb.upper(root.get("clusterType")),
                                normalize(clusterType)));
            }

            // Atlas state

            if (hasText(stateName)) {

                predicates.add(
                        cb.equal(
                                cb.upper(root.get("stateName")),
                                normalize(stateName)));
            }

            // Paused status

            if (paused != null) {

                predicates.add(
                        cb.equal(root.get("paused"), paused));
            }

            // Backup status

            if (backupEnabled != null) {

                predicates.add(
                        cb.equal(
                                root.get("backupEnabled"),
                                backupEnabled));
            }

            // Resource status

            if (resourceStatus != null) {

                predicates.add(
                        cb.equal(
                                root.get("resourceStatus"),
                                resourceStatus));
            }

            // Synchronization status

            if (syncStatus != null) {

                predicates.add(
                        cb.equal(
                                root.get("syncStatus"),
                                syncStatus));
            }

            return cb.and(
                    predicates.toArray(Predicate[]::new));
        };

        return scope(
                accountId,
                organizationId,
                projectId,
                null).and(filters);
    }

    // ==================================================
    // REUSABLE STATISTICS SPECIFICATION
    // ==================================================

    public static Specification<AtlasClusterEntity> equalTo(

            String field,
            Object value) {

        return (root, query, cb) ->

        value == null

                ? cb.isNull(root.get(field))

                : cb.equal(root.get(field), value);
    }

    private static boolean hasText(String value) {

        return value != null && !value.isBlank();
    }

    private static String normalize(String value) {

        return value.trim().toUpperCase(Locale.ROOT);
    }

    private static String escapeLike(String value) {

        return value

                .replace("\\", "\\\\")

                .replace("%", "\\%")

                .replace("_", "\\_");
    }
}