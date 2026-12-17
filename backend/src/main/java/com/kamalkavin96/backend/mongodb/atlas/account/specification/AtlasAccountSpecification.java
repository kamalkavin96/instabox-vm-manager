package com.kamalkavin96.backend.mongodb.atlas.account.specification;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class AtlasAccountSpecification {

    private AtlasAccountSpecification() {
    }

    public static Specification<AtlasAccountEntity> filter(

            String search,

            AtlasAuthType authType,

            AtlasAccountStatus status,

            AtlasSyncStatus syncStatus,

            Boolean enabled) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.isBlank()) {

                String value = "%"

                        + escapeLike(
                                search.trim()
                                        .toLowerCase(Locale.ROOT))

                        + "%";

                predicates.add(

                        cb.or(

                                cb.like(
                                        cb.lower(root.get("accountName")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("description")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("publicKey")),
                                        value,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("clientId")),
                                        value,
                                        '\\')));
            }

            if (authType != null) {

                predicates.add(
                        cb.equal(root.get("authType"), authType));
            }

            if (status != null) {

                predicates.add(
                        cb.equal(root.get("status"), status));
            }

            if (syncStatus != null) {

                predicates.add(
                        cb.equal(root.get("syncStatus"), syncStatus));
            }

            if (enabled != null) {

                predicates.add(
                        cb.equal(root.get("enabled"), enabled));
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