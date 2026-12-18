package com.kamalkavin96.backend.aws.dto.response.dynamodb;

import java.util.List;

public record AwsDynamoDbSyncResponse(

        String status,
        int successfulRegions,
        int failedRegions,
        int synchronizedTables,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                Long accountId,
                String region,
                String message
            ) {}
}
