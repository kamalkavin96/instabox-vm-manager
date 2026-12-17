package com.kamalkavin96.backend.mongodb.atlas.cluster.dto;

import java.util.UUID;

public record AtlasClusterSummaryResponse(

        UUID accountId,
        UUID organizationId,
        UUID projectId,
        UUID clusterId,

        long totalClusters,

        // Deployment types

        long freeClusters,
        long flexClusters,
        long dedicatedClusters,
        long unknownDeploymentClusters,

        // Cloud providers

        long awsClusters,
        long gcpClusters,
        long azureClusters,
        long otherProviderClusters,

        // Resource status

        long activeClusters,
        long unavailableClusters,
        long unknownResourceClusters,

        // Cluster state

        long idleClusters,
        long creatingClusters,
        long updatingClusters,
        long deletingClusters,
        long pausedClusters,
        long unpausedClusters,
        long unknownPausedClusters,

        // Backup

        long backupEnabledClusters,
        long backupDisabledClusters,
        long unknownBackupClusters,

        // Synchronization

        long pendingClusters,
        long syncingClusters,
        long syncedClusters,
        long partiallySyncedClusters,
        long failedClusters,

        // Connections

        long totalConnections

) {
}