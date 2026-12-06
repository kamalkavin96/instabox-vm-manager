package com.kamalkavin96.backend.cloudflare.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import com.kamalkavin96.backend.cloudflare.dto.response.worker.CloudflareWorkerResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.worker.CloudflareWorkerResponseDto;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareWorkerEntity;

public final class CloudflareWorkerMapper {

    private CloudflareWorkerMapper() {
    }

    public static CloudflareWorkerEntity toEntity(

            String accountId,

            CloudflareWorkerResponseDto worker,

            Map<String, Object> workerDetails

    ) {

        CloudflareWorkerEntity entity =
                new CloudflareWorkerEntity();

        entity.setAccountId(accountId);

        entity.setWorkerId(worker.id());

        entity.setName(worker.name());

        entity.setLogpush(worker.logpush());

        entity.setTags(worker.tags());

        entity.setObservability(worker.observability());

        entity.setSubdomain(worker.subdomain());

        entity.setTailConsumers(worker.tailConsumers());

        entity.setObservabilityEnabled(
                getBoolean(worker.observability(), "enabled")
        );

        entity.setSubdomainEnabled(
                getBoolean(worker.subdomain(), "enabled")
        );

        entity.setPreviewsEnabled(
                getBoolean(worker.subdomain(), "previews_enabled")
        );

        entity.setWorkerCreatedAt(worker.createdOn());

        entity.setWorkerUpdatedAt(worker.updatedOn());

        entity.setWorkerDeployedAt(worker.deployedOn());

        entity.setWorkerDetails(workerDetails);

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public static CloudflareWorkerResponse toResponse(
            CloudflareWorkerEntity entity) {

        return new CloudflareWorkerResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getWorkerId(),

                entity.getName(),

                entity.getLogpush(),

                entity.getObservabilityEnabled(),

                entity.getSubdomainEnabled(),

                entity.getPreviewsEnabled(),

                entity.getTags(),

                entity.getObservability(),

                entity.getSubdomain(),

                entity.getTailConsumers(),

                entity.getWorkerCreatedAt(),

                entity.getWorkerUpdatedAt(),

                entity.getWorkerDeployedAt(),

                entity.getSyncedAt()
        );
    }

    public static List<CloudflareWorkerResponse> toResponseList(
            List<CloudflareWorkerEntity> entities) {

        if (entities == null || entities.isEmpty()) {
            return List.of();
        }

        return entities.stream()

                .map(CloudflareWorkerMapper::toResponse)

                .toList();
    }

    private static Boolean getBoolean(
            Map<String, Object> values,
            String key) {

        if (values == null) {
            return null;
        }

        Object value = values.get(key);

        return value instanceof Boolean booleanValue
                ? booleanValue
                : null;
    }
}