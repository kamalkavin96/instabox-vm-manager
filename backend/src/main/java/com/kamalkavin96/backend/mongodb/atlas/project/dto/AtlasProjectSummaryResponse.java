package com.kamalkavin96.backend.mongodb.atlas.project.dto;

import java.util.UUID;

public record AtlasProjectSummaryResponse(

        UUID accountId,

        UUID organizationId,

        UUID projectId,

        long totalProjects,

        long activeProjects,

        long unavailableProjects,

        long unknownProjects,

        long syncedProjects,

        long syncingProjects,

        long partiallySyncedProjects,

        long failedProjects,

        long totalClusters,

        long freeClusters,

        long flexClusters,

        long dedicatedClusters,

        long unknownClusters,

        long totalConnections

) {
}