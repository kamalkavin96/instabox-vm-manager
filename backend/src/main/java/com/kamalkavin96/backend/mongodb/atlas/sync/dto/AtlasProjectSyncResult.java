package com.kamalkavin96.backend.mongodb.atlas.sync.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

public record AtlasProjectSyncResult(

        AtlasResourceSyncResult projects,

        AtlasResourceSyncResult clusters

) {

    public static AtlasProjectSyncResult empty() {

        return new AtlasProjectSyncResult(

                AtlasResourceSyncResult.empty(),

                AtlasResourceSyncResult.empty());
    }

    public static AtlasProjectSyncResult failedResult() {

        return new AtlasProjectSyncResult(

                AtlasResourceSyncResult.failedResult(),

                AtlasResourceSyncResult.empty());
    }

    public AtlasProjectSyncResult merge(
            AtlasProjectSyncResult other) {

        return new AtlasProjectSyncResult(

                projects.merge(other.projects()),

                clusters.merge(other.clusters()));
    }

    public AtlasResourceSyncResult combined() {

        return projects.merge(clusters);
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