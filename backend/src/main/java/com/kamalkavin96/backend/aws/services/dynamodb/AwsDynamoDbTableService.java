package com.kamalkavin96.backend.aws.services.dynamodb;

import com.kamalkavin96.backend.aws.client.dynamodb.AwsDynamoDbTableApiClient;
import com.kamalkavin96.backend.aws.client.account.AwsAccountApiClient;

import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.entity.dynamodb.AwsDynamoDbTableEntity;

import com.kamalkavin96.backend.aws.repository.account.AwsAccountRepository;
import com.kamalkavin96.backend.aws.repository.dynamodb.AwsDynamoDbTableRepository;

import com.kamalkavin96.backend.aws.dto.request.dynamodb.*;
import com.kamalkavin96.backend.aws.dto.response.dynamodb.*;

import com.kamalkavin96.backend.aws.mapper.dynamodb.AwsDynamoDbTableMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import software.amazon.awssdk.services.dynamodb.model.ResourceNotFoundException;
import software.amazon.awssdk.services.dynamodb.model.TableDescription;
import software.amazon.awssdk.awscore.exception.AwsServiceException;

import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class AwsDynamoDbTableService {

    private final AwsAccountRepository accountRepository;

    private final AwsDynamoDbTableRepository repository;

    private final AwsDynamoDbTableApiClient apiClient;

    private final AwsAccountApiClient accountApiClient;

    private final AwsDynamoDbPersistenceService persistenceService;

    private final AwsDynamoDbTableMapper mapper;

    // ==================== LOCAL INVENTORY ====================

    public List<AwsDynamoDbTableResponse> getAllTables() {

        return repository.findAllByOrderByTableNameAsc()
                .stream()
                .map(mapper::toResponse)
                .toList();
    }

    public AwsDynamoDbTableResponse getById(Long id) {

        return repository.findById(id)
                .map(mapper::toResponse)
                .orElseThrow(() ->
                        notFound("DynamoDB table not found")
                );
    }

    public List<AwsDynamoDbTableResponse> getByAccount(
            Long accountId
    ) {

        return repository
                .findByAccountIdOrderByTableNameAsc(accountId)
                .stream()
                .map(mapper::toResponse)
                .toList();
    }

    public List<AwsDynamoDbTableResponse> getByRegion(
            Long accountId,
            String region
    ) {

        return repository
                .findByAccountIdAndRegionOrderByTableNameAsc(
                        accountId,
                        region
                )
                .stream()
                .map(mapper::toResponse)
                .toList();
    }

    public AwsDynamoDbTableResponse getTable(
            Long accountId,
            String region,
            String tableName
    ) {

        return repository
                .findByAccountIdAndRegionAndTableName(
                        accountId,
                        region,
                        tableName
                )
                .map(mapper::toResponse)
                .orElseThrow(() ->
                        notFound("DynamoDB table not found")
                );
    }

    // ==================== LIVE DETAILS ====================

    public AwsDynamoDbTableResponse getDetails(
            Long accountId,
            String region,
            String tableName
    ) {

        AwsAccountEntity account = findAccount(accountId);

        TableDescription table =
                apiClient.describeTable(
                        account,
                        region,
                        tableName
                );

        AwsDynamoDbTableEntity entity =
                new AwsDynamoDbTableEntity();

        repository
                .findByAccountIdAndRegionAndTableName(
                        accountId,
                        region,
                        tableName
                )
                .ifPresent(local -> entity.setId(local.getId()));

        mapper.updateEntity(
                entity,
                accountId,
                region,
                table
        );

        entity.setSyncedAt(null);

        return mapper.toResponse(entity);
    }

    // ==================== CREATE ====================

    public AwsDynamoDbTableResponse createTable(
            Long accountId,
            String region,
            AwsDynamoDbCreateTableRequest request
    ) {

        AwsAccountEntity account = findAccount(accountId);

        TableDescription table =
                apiClient.createTable(
                        account,
                        region,
                        request
                );

        return persistenceService.saveTable(
                accountId,
                account.getVersion(),
                region,
                table
        );
    }

    // ==================== UPDATE ====================

    public AwsDynamoDbTableResponse updateTable(
            Long accountId,
            String region,
            String tableName,
            AwsDynamoDbUpdateTableRequest request
    ) {

        AwsAccountEntity account = findAccount(accountId);

        TableDescription table =
                apiClient.updateTable(
                        account,
                        region,
                        tableName,
                        request
                );

        return persistenceService.saveTable(
                accountId,
                account.getVersion(),
                region,
                table
        );
    }

    // ==================== DELETE ====================

    public AwsDynamoDbTableResponse deleteTable(
            Long accountId,
            String region,
            String tableName,
            String confirmation
    ) {

        if (!tableName.equals(confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Table name confirmation does not match"
            );
        }

        AwsAccountEntity account = findAccount(accountId);

        TableDescription table =
                apiClient.deleteTable(
                        account,
                        region,
                        tableName
                );

        // Deletion is asynchronous.
        // Retain metadata with DELETING status until confirmed absent.

        return persistenceService.saveTable(
                accountId,
                account.getVersion(),
                region,
                table
        );
    }

    // ==================== SINGLE TABLE SYNC ====================

    public AwsDynamoDbTableResponse syncTable(
            Long accountId,
            String region,
            String tableName
    ) {

        AwsAccountEntity account = findAccount(accountId);

        try {

            TableDescription table =
                    apiClient.describeTable(
                            account,
                            region,
                            tableName
                    );

            return persistenceService.saveTable(
                    accountId,
                    account.getVersion(),
                    region,
                    table
            );

        } catch (ResourceNotFoundException exception) {

            persistenceService.removeTable(
                    accountId,
                    account.getVersion(),
                    region,
                    tableName
            );

            throw notFound(
                    "Table no longer exists in AWS"
            );
        }
    }

    // ==================== REGION SYNC ====================

    public AwsDynamoDbSyncResponse syncRegion(
            Long accountId,
            String region,
            boolean removeMissing
    ) {

        AwsAccountEntity account = findAccount(accountId);

        SyncAccumulator result = new SyncAccumulator();

        synchronizeRegion(
                account,
                region,
                removeMissing,
                result
        );

        return result.toResponse();
    }

    // ==================== ACCOUNT SYNC ====================

    public AwsDynamoDbSyncResponse syncAccount(
            Long accountId,
            boolean removeMissing
    ) {

        AwsAccountEntity account = findAccount(accountId);

        SyncAccumulator result = new SyncAccumulator();

        synchronizeAccount(
                account,
                removeMissing,
                result
        );

        return result.toResponse();
    }

    // ==================== GLOBAL SYNC ====================

    public AwsDynamoDbSyncResponse syncAll(
            boolean removeMissing
    ) {

        SyncAccumulator result = new SyncAccumulator();

        for (AwsAccountEntity account :
                accountRepository.findAll()) {

            synchronizeAccount(
                    account,
                    removeMissing,
                    result
            );
        }

        return result.toResponse();
    }

    private void synchronizeAccount(
            AwsAccountEntity account,
            boolean removeMissing,
            SyncAccumulator result
    ) {

        try {

            var regions = accountApiClient.getRegions(account);

            for (var region : regions) {

                String status = region.optInStatus();

                if (!"opt-in-not-required".equals(status) &&
                        !"opted-in".equals(status)) {
                    continue;
                }

                synchronizeRegion(
                        account,
                        region.regionName(),
                        removeMissing,
                        result
                );
            }

        } catch (Exception exception) {

            result.addFailure(
                    account.getId(),
                    null,
                    safeError(exception)
            );
        }
    }

    private void synchronizeRegion(
            AwsAccountEntity account,
            String region,
            boolean removeMissing,
            SyncAccumulator result
    ) {

        try {

            List<TableDescription> tables =
                    apiClient.listTables(account, region);

            int count = persistenceService.saveTables(
                    account.getId(),
                    account.getVersion(),
                    region,
                    tables,
                    removeMissing
            );

            result.successfulRegions++;
            result.synchronizedTables += count;

        } catch (Exception exception) {

            log.warn(
                    "DynamoDB synchronization failed: account={}, region={}, type={}",
                    account.getId(),
                    region,
                    exception.getClass().getSimpleName()
            );

            result.addFailure(
                    account.getId(),
                    region,
                    safeError(exception)
            );
        }
    }

    private String safeError(Exception exception) {

        if (exception instanceof AwsServiceException aws &&
                aws.awsErrorDetails() != null) {

            return aws.awsErrorDetails().errorCode();
        }

        if (exception instanceof ResponseStatusException response) {

            return response.getReason();
        }

        return "Synchronization failed";
    }

    private AwsAccountEntity findAccount(Long accountId) {

        return accountRepository.findById(accountId)
                .orElseThrow(() ->
                        notFound("AWS account not found")
                );
    }

    private ResponseStatusException notFound(String message) {

        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                message
        );
    }

    private static class SyncAccumulator {

        private int successfulRegions;

        private int failedRegions;

        private int synchronizedTables;

        private final List<AwsDynamoDbSyncResponse.SyncFailure>
                failures = new ArrayList<>();

        void addFailure(
                Long accountId,
                String region,
                String message
        ) {

            failedRegions++;

            failures.add(
                    new AwsDynamoDbSyncResponse.SyncFailure(
                            accountId,
                            region,
                            message
                    )
            );
        }

        AwsDynamoDbSyncResponse toResponse() {

            String status;

            if (failedRegions == 0 && successfulRegions == 0) {

                status = "EMPTY";

            } else if (failedRegions == 0) {

                status = "SUCCESS";

            } else if (successfulRegions == 0) {

                status = "FAILED";

            } else {

                status = "PARTIAL_SUCCESS";
            }

            return new AwsDynamoDbSyncResponse(
                    status,
                    successfulRegions,
                    failedRegions,
                    synchronizedTables,
                    List.copyOf(failures)
            );
        }
    }
}