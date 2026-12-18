package com.kamalkavin96.backend.mongodb.atlas.sync.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

public record AtlasAccountSyncResult(

        UUID accountId,
        String accountName,
        AtlasAccountStatus accountStatus,
        AtlasSyncStatus syncStatus,
        AtlasResourceSyncResult organizations,
        AtlasResourceSyncResult projects,
        AtlasResourceSyncResult clusters,
        String error,
        Instant startedAt,
        Instant completedAt,
        long durationMs
    ) {
        // ==================================================
        // COMPLETED SYNCHRONIZATION
        // ==================================================
        public static AtlasAccountSyncResult completed(
                UUID accountId,
                String accountName,
                AtlasAccountStatus accountStatus,
                AtlasOrganizationSyncResult result,
                String error,
                Instant startedAt
        ) {
            Instant completedAt = Instant.now();
            return new AtlasAccountSyncResult(
                    accountId,
                    accountName,
                    accountStatus,
                    result.status(),
                    result.organizations(),
                    result.projects(),
                    result.clusters(),
                    error,
                    startedAt,
                    completedAt,
                    Duration.between(startedAt, completedAt).toMillis());
        }

        // ==================================================
        // FAILED ACCOUNT SYNCHRONIZATION
        // ==================================================
        public static AtlasAccountSyncResult failed(
                UUID accountId,
                String accountName,
                AtlasAccountStatus accountStatus,
                AtlasOrganizationSyncResult result,
                String error,
                Instant startedAt
        ) {
            Instant completedAt = Instant.now();
            return new AtlasAccountSyncResult(
                    accountId,
                    accountName,
                    accountStatus,
                    AtlasSyncStatus.FAILED,
                    result.organizations(),
                    result.projects(),
                    result.clusters(),
                    error,
                    startedAt,
                    completedAt,
                    Duration.between(startedAt, completedAt).toMillis());
        }

        // ==================================================
        // COMBINED RESOURCE COUNTS
        // ==================================================
        public AtlasResourceSyncResult combined() {
            return organizations.merge(projects).merge(clusters);
        }

        public long totalCreated() {
            return combined().created();
        }

        public long totalUpdated() {
            return combined().updated();
        }

        public long totalUnavailable() {
            return combined().unavailable();
        }

        public long totalFailed() {
            return combined().failed();
        }

        public long totalProcessed() {
            return combined().total();
        }
}
