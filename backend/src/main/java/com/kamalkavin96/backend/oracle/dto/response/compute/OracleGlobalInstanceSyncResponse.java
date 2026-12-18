package com.kamalkavin96.backend.oracle.dto.response.compute;

import java.time.OffsetDateTime;
import java.util.List;

public record OracleGlobalInstanceSyncResponse(

        String status,
        int totalTenancies,
        int successfulTenancies,
        int partialTenancies,
        int failedTenancies,
        int synchronizedInstances,
        OffsetDateTime startedAt,
        OffsetDateTime completedAt,
        List<OracleInstanceSyncResponse> results,
        List<TenancyFailure> failures
    ) {
        public record TenancyFailure(

                String tenancyId,
                String accountName,
                String message
            ) {}
}
