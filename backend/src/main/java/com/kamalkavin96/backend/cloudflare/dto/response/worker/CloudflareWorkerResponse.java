package com.kamalkavin96.backend.cloudflare.dto.response.worker;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record CloudflareWorkerResponse(

        Long id,

        String accountId,

        String workerId,

        String name,

        Boolean logpush,

        Boolean observabilityEnabled,

        Boolean subdomainEnabled,

        Boolean previewsEnabled,

        List<String> tags,

        Map<String, Object> observability,

        Map<String, Object> subdomain,

        List<Map<String, Object>> tailConsumers,

        OffsetDateTime workerCreatedAt,

        OffsetDateTime workerUpdatedAt,

        OffsetDateTime workerDeployedAt,

        OffsetDateTime syncedAt

) {
}