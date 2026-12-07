package com.kamalkavin96.backend.aws.client.dynamodb;

import com.kamalkavin96.backend.aws.config.AwsClientFactory;
import com.kamalkavin96.backend.aws.security.AwsAuthenticationService;

import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;

import com.kamalkavin96.backend.aws.dto.request.dynamodb.AwsDynamoDbCreateTableRequest;
import com.kamalkavin96.backend.aws.dto.request.dynamodb.AwsDynamoDbUpdateTableRequest;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.*;

import software.amazon.awssdk.services.sts.StsClient;

import java.util.*;
import java.util.function.Function;

@Component
@RequiredArgsConstructor
public class AwsDynamoDbTableApiClient {

    private final AwsClientFactory clientFactory;

    private final AwsAuthenticationService authenticationService;

    private <T> T execute(
            AwsAccountEntity account,
            String region,
            Function<DynamoDbClient, T> operation
    ) {

        try (
                var context =
                        authenticationService.createContext(account);

                StsClient sts =
                        clientFactory.createStsClient(
                                context.provider(),
                                account.getDefaultRegion()
                        );

                DynamoDbClient client =
                        clientFactory.createDynamoDbClient(
                                context.provider(),
                                region
                        )
        ) {

            String actualAccount =
                    sts.getCallerIdentity().account();

            if (!Objects.equals(
                    account.getAccountNumber(),
                    actualAccount
            )) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "AWS credentials resolve to another account"
                );
            }

            return operation.apply(client);
        }
    }

    // ==================== LIST TABLES ====================

    public List<TableDescription> listTables(
            AwsAccountEntity account,
            String region
    ) {

        return execute(account, region, client -> {

            List<TableDescription> tables =
                    new ArrayList<>();

            for (ListTablesResponse page :
                    client.listTablesPaginator(
                            ListTablesRequest.builder()
                                    .limit(100)
                                    .build()
                    )) {

                for (String tableName : page.tableNames()) {

                    tables.add(
                            client.describeTable(
                                    DescribeTableRequest.builder()
                                            .tableName(tableName)
                                            .build()
                            ).table()
                    );
                }
            }

            return tables;
        });
    }

    // ==================== DESCRIBE TABLE ====================

    public TableDescription describeTable(
            AwsAccountEntity account,
            String region,
            String tableName
    ) {

        return execute(
                account,
                region,
                client -> client.describeTable(
                        DescribeTableRequest.builder()
                                .tableName(tableName)
                                .build()
                ).table()
        );
    }

    // ==================== CREATE TABLE ====================

    public TableDescription createTable(
            AwsAccountEntity account,
            String region,
            AwsDynamoDbCreateTableRequest request
    ) {

        List<AttributeDefinition> attributes =
                new ArrayList<>();

        List<KeySchemaElement> keys =
                new ArrayList<>();

        attributes.add(
                AttributeDefinition.builder()
                        .attributeName(request.partitionKey())
                        .attributeType(request.partitionKeyType())
                        .build()
        );

        keys.add(
                KeySchemaElement.builder()
                        .attributeName(request.partitionKey())
                        .keyType(KeyType.HASH)
                        .build()
        );

        if (request.sortKey() != null &&
                !request.sortKey().isBlank()) {

            if (request.sortKeyType() == null) {
                throw badRequest("Sort key type is required");
            }

            if (request.partitionKey().equals(request.sortKey())) {
                throw badRequest(
                        "Partition key and sort key must be different"
                );
            }

            attributes.add(
                    AttributeDefinition.builder()
                            .attributeName(request.sortKey())
                            .attributeType(request.sortKeyType())
                            .build()
            );

            keys.add(
                    KeySchemaElement.builder()
                            .attributeName(request.sortKey())
                            .keyType(KeyType.RANGE)
                            .build()
            );
        }

        CreateTableRequest.Builder builder =
                CreateTableRequest.builder()
                        .tableName(request.tableName())
                        .attributeDefinitions(attributes)
                        .keySchema(keys)
                        .billingMode(request.billingMode())
                        .tableClass(
                                request.tableClass() == null
                                        ? "STANDARD"
                                        : request.tableClass()
                        )
                        .deletionProtectionEnabled(
                                Boolean.TRUE.equals(
                                        request.deletionProtectionEnabled()
                                )
                        );

        if ("PROVISIONED".equals(request.billingMode())) {

            builder.provisionedThroughput(
                    buildThroughput(
                            request.readCapacityUnits(),
                            request.writeCapacityUnits()
                    )
            );

        } else if (request.readCapacityUnits() != null ||
                request.writeCapacityUnits() != null) {

            throw badRequest(
                    "Provisioned capacity is not valid for on-demand tables"
            );
        }

        if (Boolean.TRUE.equals(request.streamEnabled())) {

            if (request.streamViewType() == null) {
                throw badRequest("Stream view type is required");
            }

            builder.streamSpecification(
                    StreamSpecification.builder()
                            .streamEnabled(true)
                            .streamViewType(request.streamViewType())
                            .build()
            );
        }

        if (request.tags() != null &&
                !request.tags().isEmpty()) {

            builder.tags(
                    request.tags().entrySet()
                            .stream()
                            .map(entry ->
                                    Tag.builder()
                                            .key(entry.getKey())
                                            .value(entry.getValue())
                                            .build()
                            )
                            .toList()
            );
        }

        return execute(
                account,
                region,
                client -> client.createTable(
                        builder.build()
                ).tableDescription()
        );
    }

    // ==================== UPDATE TABLE ====================

    public TableDescription updateTable(
            AwsAccountEntity account,
            String region,
            String tableName,
            AwsDynamoDbUpdateTableRequest request
    ) {

        return execute(account, region, client -> {

            TableDescription existing =
                    client.describeTable(
                            DescribeTableRequest.builder()
                                    .tableName(tableName)
                                    .build()
                    ).table();

            String existingBillingMode =
                    existing.billingModeSummary() == null
                            ? "PROVISIONED"
                            : existing.billingModeSummary()
                            .billingModeAsString();

            String effectiveBillingMode =
                    request.billingMode() == null
                            ? existingBillingMode
                            : request.billingMode();

            UpdateTableRequest.Builder builder =
                    UpdateTableRequest.builder()
                            .tableName(tableName);

            boolean changed = false;

            if (request.billingMode() != null &&
                    !request.billingMode().equals(existingBillingMode)) {

                builder.billingMode(request.billingMode());
                changed = true;
            }

            boolean capacityRequested =
                    request.readCapacityUnits() != null ||
                            request.writeCapacityUnits() != null;

            boolean switchingToProvisioned =
                    "PROVISIONED".equals(effectiveBillingMode) &&
                            !"PROVISIONED".equals(existingBillingMode);

            if (capacityRequested || switchingToProvisioned) {

                if (!"PROVISIONED".equals(effectiveBillingMode)) {
                    throw badRequest(
                            "Capacity can only be configured in provisioned mode"
                    );
                }

                builder.provisionedThroughput(
                        buildThroughput(
                                request.readCapacityUnits(),
                                request.writeCapacityUnits()
                        )
                );

                changed = true;
            }

            if (request.tableClass() != null) {

                String currentClass =
                        existing.tableClassSummary() == null
                                ? "STANDARD"
                                : existing.tableClassSummary()
                                .tableClassAsString();

                if (!request.tableClass().equals(currentClass)) {

                    builder.tableClass(request.tableClass());
                    changed = true;
                }
            }

            if (request.deletionProtectionEnabled() != null &&
                    !Objects.equals(
                            request.deletionProtectionEnabled(),
                            Boolean.TRUE.equals(
                                    existing.deletionProtectionEnabled()
                            )
                    )) {

                builder.deletionProtectionEnabled(
                        request.deletionProtectionEnabled()
                );

                changed = true;
            }

            if (request.streamEnabled() != null) {

                boolean currentEnabled =
                        existing.streamSpecification() != null &&
                                Boolean.TRUE.equals(
                                        existing.streamSpecification()
                                                .streamEnabled()
                                );

                String currentViewType =
                        existing.streamSpecification() == null
                                ? null
                                : existing.streamSpecification()
                                .streamViewTypeAsString();

                boolean viewChanged =
                        Boolean.TRUE.equals(request.streamEnabled()) &&
                                !Objects.equals(
                                        request.streamViewType(),
                                        currentViewType
                                );

                if (currentEnabled != request.streamEnabled() ||
                        viewChanged) {

                    StreamSpecification.Builder stream =
                            StreamSpecification.builder()
                                    .streamEnabled(
                                            request.streamEnabled()
                                    );

                    if (request.streamEnabled()) {

                        if (request.streamViewType() == null) {
                            throw badRequest(
                                    "Stream view type is required"
                            );
                        }

                        stream.streamViewType(
                                request.streamViewType()
                        );
                    }

                    builder.streamSpecification(stream.build());

                    changed = true;
                }
            }

            if (!changed) {
                return existing;
            }

            return client.updateTable(
                    builder.build()
            ).tableDescription();
        });
    }

    // ==================== DELETE TABLE ====================

    public TableDescription deleteTable(
            AwsAccountEntity account,
            String region,
            String tableName
    ) {

        return execute(
                account,
                region,
                client -> client.deleteTable(
                        DeleteTableRequest.builder()
                                .tableName(tableName)
                                .build()
                ).tableDescription()
        );
    }

    // ==================== HELPERS ====================

    private ProvisionedThroughput buildThroughput(
            Long readCapacity,
            Long writeCapacity
    ) {

        if (readCapacity == null ||
                writeCapacity == null ||
                readCapacity < 1 ||
                writeCapacity < 1) {

            throw badRequest(
                    "Positive read and write capacity units are required"
            );
        }

        return ProvisionedThroughput.builder()
                .readCapacityUnits(readCapacity)
                .writeCapacityUnits(writeCapacity)
                .build();
    }

    private ResponseStatusException badRequest(
            String message
    ) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }
}