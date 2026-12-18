package com.kamalkavin96.backend.oracle.dto.response.compute;

import java.time.OffsetDateTime;
import java.util.List;

public record OracleInstanceSyncResponse(

        String tenancyId,
        String status,
        int totalRegions,
        int totalCompartments,
        int totalScopes,
        int successfulScopes,
        int failedScopes,
        int synchronizedInstances,
        int totalLocalInstances,
        OffsetDateTime startedAt,
        OffsetDateTime completedAt,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                String compartmentId,
                String compartmentName,
                String region,
                String message
            ) {}
}
