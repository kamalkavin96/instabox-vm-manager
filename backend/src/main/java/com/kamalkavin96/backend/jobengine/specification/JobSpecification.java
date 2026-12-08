package com.kamalkavin96.backend.jobengine.specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import com.kamalkavin96.backend.jobengine.dto.request.JobFilterRequest;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;

import jakarta.persistence.criteria.Predicate;

public final class JobSpecification {

    private JobSpecification() {
    }

    public static Specification<JobEntity> filter(
            JobFilterRequest filter) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getJobId())) {

                predicates.add(
                        cb.equal(
                                root.get("jobId"),
                                filter.getJobId().trim()));
            }

            if (StringUtils.hasText(filter.getJobType())) {

                predicates.add(
                        cb.equal(
                                root.get("jobType"),
                                filter.getJobType().trim()));
            }

            if (StringUtils.hasText(filter.getProvider())) {

                predicates.add(
                        cb.equal(
                                root.get("provider"),
                                filter.getProvider().trim()));
            }

            if (filter.getStatus() != null) {

                predicates.add(
                        cb.equal(
                                root.get("status"),
                                filter.getStatus()));
            }

            if (filter.getPriority() != null) {

                predicates.add(
                        cb.equal(
                                root.get("priority"),
                                filter.getPriority()));
            }

            if (StringUtils.hasText(filter.getAccountId())) {

                predicates.add(
                        cb.equal(
                                root.get("accountId"),
                                filter.getAccountId().trim()));
            }

            if (StringUtils.hasText(filter.getResourceId())) {

                predicates.add(
                        cb.equal(
                                root.get("resourceId"),
                                filter.getResourceId().trim()));
            }

            if (StringUtils.hasText(filter.getProcessorId())) {

                predicates.add(
                        cb.equal(
                                root.get("processorId"),
                                filter.getProcessorId().trim()));
            }

            if (StringUtils.hasText(filter.getCreatedBy())) {

                predicates.add(
                        cb.equal(
                                root.get("createdBy"),
                                filter.getCreatedBy().trim()));
            }

            if (filter.getCreatedFrom() != null) {

                predicates.add(
                        cb.greaterThanOrEqualTo(
                                root.get("createdAt"),
                                filter.getCreatedFrom()));
            }

            if (filter.getCreatedTo() != null) {

                predicates.add(
                        cb.lessThanOrEqualTo(
                                root.get("createdAt"),
                                filter.getCreatedTo()));
            }

            if (StringUtils.hasText(filter.getSearch())) {

                String search = "%"
                        + escapeLike(
                                filter.getSearch()
                                        .trim()
                                        .toLowerCase(Locale.ROOT))
                        + "%";

                predicates.add(
                        cb.or(

                                cb.like(
                                        cb.lower(root.get("jobId")),
                                        search,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("jobName")),
                                        search,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("jobType")),
                                        search,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("resourceName")),
                                        search,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("resourceId")),
                                        search,
                                        '\\'),

                                cb.like(
                                        cb.lower(root.get("description")),
                                        search,
                                        '\\')));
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