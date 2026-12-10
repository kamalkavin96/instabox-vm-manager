package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import java.time.Instant;

public record AivenKafkaNativeAclResponse(

        Long serviceId,

        String aclId,

        String principal,

        String host,

        String resourceType,

        String resourceName,

        String patternType,

        String operation,

        String permissionType,

        Instant fetchedAt

) {
}