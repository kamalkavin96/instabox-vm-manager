package com.kamalkavin96.backend.mongodb.atlas.account.dto;

import java.util.UUID;

public record AtlasAccountSummaryResponse(

        UUID accountId,

        long totalAccounts,

        long enabledAccounts,

        long disabledAccounts,

        long activeAccounts,

        long invalidCredentialAccounts,

        long accessDeniedAccounts,

        long apiKeyAccounts,

        long serviceAccounts,

        long syncingAccounts,

        long totalOrganizations,

        long totalProjects,

        long totalClusters,

        long freeClusters,

        long flexClusters,

        long dedicatedClusters,

        long unknownClusters,

        long totalConnections

) {
}