package com.kamalkavin96.backend.aws.dto.response.dynamodb;

import java.time.OffsetDateTime;
import java.util.Map;

public record AwsDynamoDbTableResponse(

        Long id,

        Long accountId,

        String region,

        String tableId,

        String tableName,

        String tableArn,

        String tableStatus,

        String billingMode,

        String tableClass,

        String partitionKey,

        String partitionKeyType,

        String sortKey,

        String sortKeyType,

        Long itemCount,

        Long tableSizeBytes,

        Long readCapacityUnits,

        Long writeCapacityUnits,

        Boolean deletionProtectionEnabled,

        Boolean streamEnabled,

        String streamViewType,

        String streamArn,

        Map<String, Object> tableDetails,

        OffsetDateTime awsCreatedAt,

        OffsetDateTime syncedAt

) {
}