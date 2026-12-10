package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import java.time.Instant;

public record AivenPostgresConnectionResponse(

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceVersion,

        String state,

        String host,

        Integer port,

        String database,

        String username,

        String providerSslMode,

        String sslMode,

        String jdbcUrl,

        String connectionUri,

        boolean passwordIncluded,

        Instant fetchedAt

) {
}