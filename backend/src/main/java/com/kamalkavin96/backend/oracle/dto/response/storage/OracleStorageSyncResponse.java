package com.kamalkavin96.backend.oracle.dto.response.storage;

import java.time.OffsetDateTime;
import java.util.List;

public record OracleStorageSyncResponse(

        String status,
        int totalTenancies,
        int successfulScopes,
        int failedScopes,
        int synchronizedResources,
        OffsetDateTime startedAt,
        OffsetDateTime completedAt,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                String tenancyId,
                String compartmentId,
                String region,
                String resourceType,
                String message
            ) {}
}
