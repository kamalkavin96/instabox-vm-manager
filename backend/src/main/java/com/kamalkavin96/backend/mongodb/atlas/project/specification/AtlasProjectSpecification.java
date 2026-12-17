package com.kamalkavin96.backend.mongodb.atlas.project.specification;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public final class AtlasProjectSpecification {

    private AtlasProjectSpecification() {
    }

    public static Specification<AtlasProjectEntity> filter(

            UUID accountId,

            UUID organizationId,

            String search,

            AtlasResourceStatus resourceStatus,

            AtlasSyncStatus syncStatus) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            // Account filter

            if (accountId != null) {

                predicates.add(
                        cb.equal(
                                root.get("accountId"),
                                accountId));
            }

            // Organization filter

            if (organizationId != null) {

                predicates.add(
                        cb.equal(
                                root.get("organizationId"),
                                organizationId));
            }

            // Search filter

            if (search != null && !search.isBlank()) {

                String value = "%"

                        + escapeLike(
                                search.trim()
                                        .toLowerCase(Locale.ROOT))

                        + "%";

                predicates.add(

                        cb.or(

                                cb.like(
                                        cb.lower(root.get("projectName")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("projectId")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("description")),
                                        value,
                                        '\\')));
            }

            // Resource status filter

            if (resourceStatus != null) {

                predicates.add(
                        cb.equal(
                                root.get("resourceStatus"),
                                resourceStatus));
            }

            // Synchronization status filter

            if (syncStatus != null) {

                predicates.add(
                        cb.equal(
                                root.get("syncStatus"),
                                syncStatus));
            }

            return cb.and(
                    predicates.toArray(Predicate[]::new));
        };
    }

    private static String escapeLike(String value) {

        return value

                .replace("\\", "\\\\")

                .replace("%", "\\%")

                .replace("_", "\\_");
    }
}