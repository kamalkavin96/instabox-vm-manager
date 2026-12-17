package com.kamalkavin96.backend.mongodb.atlas.organization.dto;

import java.util.UUID;

public record AtlasOrganizationSummaryResponse(

        UUID accountId,

        UUID organizationId,

        long totalOrganizations,

        long activeOrganizations,

        long unavailableOrganizations,

        long unknownOrganizations,

        long syncedOrganizations,

        long syncingOrganizations,

        long partiallySyncedOrganizations,

        long failedOrganizations,

        long totalProjects,

        long totalClusters,

        long freeClusters,

        long flexClusters,

        long dedicatedClusters,

        long unknownClusters,

        long totalConnections

) {
}