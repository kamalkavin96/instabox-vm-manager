package com.kamalkavin96.backend.aws.mapper.dynamodb;

import com.kamalkavin96.backend.aws.dto.response.dynamodb.AwsDynamoDbTableResponse;
import com.kamalkavin96.backend.aws.entity.dynamodb.AwsDynamoDbTableEntity;

import org.springframework.stereotype.Component;

import software.amazon.awssdk.services.dynamodb.model.*;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Component
public class AwsDynamoDbTableMapper {

    public void updateEntity(
            AwsDynamoDbTableEntity entity,
            Long accountId,
            String region,
            TableDescription table
    ) {

        OffsetDateTime now =
                OffsetDateTime.now(ZoneOffset.UTC);

        entity.setAccountId(accountId);
        entity.setRegion(region);

        entity.setTableId(table.tableId());
        entity.setTableName(table.tableName());
        entity.setTableArn(table.tableArn());
        entity.setTableStatus(table.tableStatusAsString());

        entity.setBillingMode(
                table.billingModeSummary() == null
                        ? "PROVISIONED"
                        : table.billingModeSummary().billingModeAsString()
        );

        entity.setTableClass(
                table.tableClassSummary() == null
                        ? "STANDARD"
                        : table.tableClassSummary().tableClassAsString()
        );

        entity.setPartitionKey(null);
        entity.setPartitionKeyType(null);
        entity.setSortKey(null);
        entity.setSortKeyType(null);

        Map<String, String> attributeTypes =
                new HashMap<>();

        for (AttributeDefinition attribute :
                table.attributeDefinitions()) {

            attributeTypes.put(
                    attribute.attributeName(),
                    attribute.attributeTypeAsString()
            );
        }

        for (KeySchemaElement key : table.keySchema()) {

            if (key.keyType() == KeyType.HASH) {

                entity.setPartitionKey(key.attributeName());

                entity.setPartitionKeyType(
                        attributeTypes.get(key.attributeName())
                );
            }

            if (key.keyType() == KeyType.RANGE) {

                entity.setSortKey(key.attributeName());

                entity.setSortKeyType(
                        attributeTypes.get(key.attributeName())
                );
            }
        }

        entity.setItemCount(table.itemCount());
        entity.setTableSizeBytes(table.tableSizeBytes());

        entity.setReadCapacityUnits(
                table.provisionedThroughput() == null
                        ? null
                        : table.provisionedThroughput().readCapacityUnits()
        );

        entity.setWriteCapacityUnits(
                table.provisionedThroughput() == null
                        ? null
                        : table.provisionedThroughput().writeCapacityUnits()
        );

        entity.setDeletionProtectionEnabled(
                Boolean.TRUE.equals(
                        table.deletionProtectionEnabled()
                )
        );

        entity.setStreamEnabled(
                table.streamSpecification() != null &&
                        Boolean.TRUE.equals(
                                table.streamSpecification().streamEnabled()
                        )
        );

        entity.setStreamViewType(
                table.streamSpecification() == null
                        ? null
                        : table.streamSpecification().streamViewTypeAsString()
        );

        entity.setStreamArn(table.latestStreamArn());

        entity.setAwsCreatedAt(
                table.creationDateTime() == null
                        ? null
                        : table.creationDateTime()
                        .atOffset(ZoneOffset.UTC)
        );

        entity.setTableDetails(toDetails(table));

        if (entity.getCreatedAt() == null) {
            entity.setCreatedAt(now);
        }

        entity.setUpdatedAt(now);
        entity.setSyncedAt(now);
    }

    public Map<String, Object> toDetails(
            TableDescription table
    ) {

        Map<String, Object> details =
                new LinkedHashMap<>();

        details.put("tableId", table.tableId());
        details.put("tableName", table.tableName());
        details.put("tableArn", table.tableArn());
        details.put("tableStatus", table.tableStatusAsString());
        details.put("itemCount", table.itemCount());
        details.put("tableSizeBytes", table.tableSizeBytes());

        details.put(
                "attributeDefinitions",
                table.attributeDefinitions()
                        .stream()
                        .map(attribute -> Map.of(
                                "attributeName",
                                attribute.attributeName(),
                                "attributeType",
                                attribute.attributeTypeAsString()
                        ))
                        .toList()
        );

        details.put(
                "keySchema",
                mapKeySchema(table.keySchema())
        );

        details.put(
                "globalSecondaryIndexes",
                table.globalSecondaryIndexes()
                        .stream()
                        .map(this::mapGlobalIndex)
                        .toList()
        );

        details.put(
                "localSecondaryIndexes",
                table.localSecondaryIndexes()
                        .stream()
                        .map(this::mapLocalIndex)
                        .toList()
        );

        details.put(
                "replicas",
                table.replicas()
                        .stream()
                        .map(replica -> {

                            Map<String, Object> result =
                                    new LinkedHashMap<>();

                            result.put(
                                    "regionName",
                                    replica.regionName()
                            );

                            result.put(
                                    "status",
                                    replica.replicaStatusAsString()
                            );

                            return result;
                        })
                        .toList()
        );

        details.put(
                "deletionProtectionEnabled",
                table.deletionProtectionEnabled()
        );

        details.put(
                "latestStreamArn",
                table.latestStreamArn()
        );

        details.put(
                "creationDateTime",
                table.creationDateTime() == null
                        ? null
                        : table.creationDateTime().toString()
        );

        if (table.sseDescription() != null) {

            Map<String, Object> encryption =
                    new LinkedHashMap<>();

            encryption.put(
                    "status",
                    table.sseDescription().statusAsString()
            );

            encryption.put(
                    "type",
                    table.sseDescription().sseTypeAsString()
            );

            encryption.put(
                    "kmsMasterKeyArn",
                    table.sseDescription().kmsMasterKeyArn()
            );

            details.put("encryption", encryption);
        }

        return details;
    }

    private List<Map<String, String>> mapKeySchema(
            List<KeySchemaElement> schema
    ) {

        return schema.stream()
                .map(key -> Map.of(
                        "attributeName", key.attributeName(),
                        "keyType", key.keyTypeAsString()
                ))
                .toList();
    }

    private Map<String, Object> mapGlobalIndex(
            GlobalSecondaryIndexDescription index
    ) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("indexName", index.indexName());
        result.put("indexArn", index.indexArn());
        result.put("indexStatus", index.indexStatusAsString());
        result.put("itemCount", index.itemCount());
        result.put("indexSizeBytes", index.indexSizeBytes());

        result.put(
                "keySchema",
                mapKeySchema(index.keySchema())
        );

        result.put(
                "projection",
                mapProjection(index.projection())
        );

        if (index.provisionedThroughput() != null) {

            result.put(
                    "readCapacityUnits",
                    index.provisionedThroughput().readCapacityUnits()
            );

            result.put(
                    "writeCapacityUnits",
                    index.provisionedThroughput().writeCapacityUnits()
            );
        }

        return result;
    }

    private Map<String, Object> mapLocalIndex(
            LocalSecondaryIndexDescription index
    ) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("indexName", index.indexName());
        result.put("indexArn", index.indexArn());
        result.put("itemCount", index.itemCount());
        result.put("indexSizeBytes", index.indexSizeBytes());

        result.put(
                "keySchema",
                mapKeySchema(index.keySchema())
        );

        result.put(
                "projection",
                mapProjection(index.projection())
        );

        return result;
    }

    private Map<String, Object> mapProjection(
            Projection projection
    ) {

        if (projection == null) {
            return Collections.emptyMap();
        }

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "projectionType",
                projection.projectionTypeAsString()
        );

        result.put(
                "nonKeyAttributes",
                projection.nonKeyAttributes()
        );

        return result;
    }

    public AwsDynamoDbTableResponse toResponse(
            AwsDynamoDbTableEntity entity
    ) {

        return new AwsDynamoDbTableResponse(
                entity.getId(),
                entity.getAccountId(),
                entity.getRegion(),
                entity.getTableId(),
                entity.getTableName(),
                entity.getTableArn(),
                entity.getTableStatus(),
                entity.getBillingMode(),
                entity.getTableClass(),
                entity.getPartitionKey(),
                entity.getPartitionKeyType(),
                entity.getSortKey(),
                entity.getSortKeyType(),
                entity.getItemCount(),
                entity.getTableSizeBytes(),
                entity.getReadCapacityUnits(),
                entity.getWriteCapacityUnits(),
                entity.getDeletionProtectionEnabled(),
                entity.getStreamEnabled(),
                entity.getStreamViewType(),
                entity.getStreamArn(),
                entity.getTableDetails(),
                entity.getAwsCreatedAt(),
                entity.getSyncedAt()
        );
    }
}