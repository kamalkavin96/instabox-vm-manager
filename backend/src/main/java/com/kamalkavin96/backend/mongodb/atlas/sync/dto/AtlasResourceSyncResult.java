package com.kamalkavin96.backend.mongodb.atlas.sync.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

public record AtlasResourceSyncResult(

        long created,
        long updated,
        long unavailable,
        long failed
    ) {
        public static AtlasResourceSyncResult empty() {
            return new AtlasResourceSyncResult(0, 0, 0, 0);
        }

        public static AtlasResourceSyncResult createdResult() {
            return new AtlasResourceSyncResult(1, 0, 0, 0);
        }

        public static AtlasResourceSyncResult updatedResult() {
            return new AtlasResourceSyncResult(0, 1, 0, 0);
        }

        public static AtlasResourceSyncResult unavailableResult() {
            return new AtlasResourceSyncResult(0, 0, 1, 0);
        }

        public static AtlasResourceSyncResult failedResult() {
            return new AtlasResourceSyncResult(0, 0, 0, 1);
        }

        // Merge Results
        public AtlasResourceSyncResult merge(AtlasResourceSyncResult other) {
            return new AtlasResourceSyncResult(
                    created + other.created(),
                    updated + other.updated(),
                    unavailable + other.unavailable(),
                    failed + other.failed());
        }

        // Successful Operations
        public long successful() {
            return created + updated + unavailable;
        }

        // Total Processed Resources
        public long total() {
            return successful() + failed;
        }

        // Overall Synchronization Status
        public AtlasSyncStatus status() {
            if (failed == 0) {
                return AtlasSyncStatus.SUCCESS;
            }
            if (successful() == 0) {
                return AtlasSyncStatus.FAILED;
            }
            return AtlasSyncStatus.PARTIAL_SUCCESS;
        }
}
