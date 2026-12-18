package com.kamalkavin96.backend.oracle.dto.response.heatwave;

import java.time.OffsetDateTime;
import java.util.List;

public record OracleHeatWaveSyncResponse(

        String scope,
        String status,
        int totalTenancies,
        int totalScopes,
        int successfulScopes,
        int failedScopes,
        int synchronizedDbSystems,
        OffsetDateTime startedAt,
        OffsetDateTime completedAt,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                String tenancyId,
                String compartmentId,
                String region,
                String message
            ) {}
}
