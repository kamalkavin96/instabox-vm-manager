package com.kamalkavin96.backend.oracle.dto.response.objectstorage;

import java.util.List;

public record OracleBucketSyncResponse(

        String status,
        int totalTenancies,
        int successfulScopes,
        int failedScopes,
        int synchronizedBuckets,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                String tenancyId,
                String compartmentId,
                String region,
                String message
            ) {}
}
