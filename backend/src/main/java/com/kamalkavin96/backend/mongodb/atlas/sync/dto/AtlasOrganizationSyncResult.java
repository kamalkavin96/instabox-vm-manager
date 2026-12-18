package com.kamalkavin96.backend.mongodb.atlas.sync.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

public record AtlasOrganizationSyncResult(

        AtlasResourceSyncResult organizations,
        AtlasResourceSyncResult projects,
        AtlasResourceSyncResult clusters
    ) {
        public static AtlasOrganizationSyncResult empty() {
            return new AtlasOrganizationSyncResult(
                    AtlasResourceSyncResult.empty(), AtlasResourceSyncResult.empty(), AtlasResourceSyncResult.empty());
        }

        public static AtlasOrganizationSyncResult failedResult() {
            return new AtlasOrganizationSyncResult(
                    AtlasResourceSyncResult.failedResult(),
                    AtlasResourceSyncResult.empty(),
                    AtlasResourceSyncResult.empty());
        }

        public AtlasOrganizationSyncResult merge(AtlasOrganizationSyncResult other) {
            return new AtlasOrganizationSyncResult(
                    organizations.merge(other.organizations()),
                    projects.merge(other.projects()),
                    clusters.merge(other.clusters()));
        }

        public AtlasResourceSyncResult combined() {
            return organizations.merge(projects).merge(clusters);
        }

        public AtlasSyncStatus status() {
            return combined().status();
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
