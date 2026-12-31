package com.kamalkavin96.backend.aiven.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record AivenServiceResponse(

        UUID id,
        String organizationId,
        String projectId,
        String serviceName,
        String serviceType,
        String serviceTypeDescription,
        String serviceVersion,
        String state,
        String plan,
        String cloudName,
        String cloudDescription,
        BigDecimal planPriceUsd,
        Integer nodeCount,
        Integer nodeCpuCount,
        Integer nodeMemoryMb,
        Long diskSpaceMb,
        String host,
        Integer port,
        Boolean terminationProtection,
        Boolean enhancedLogging,
        String maintenanceDay,
        String maintenanceTime,
        Boolean maintenanceEnabled,
        Instant createTime,
        Instant updateTime,
        Instant firstUseTime,
        Instant syncedAt,
        Instant createdAt,
        Instant updatedAt,
        String notes
    ) {}
