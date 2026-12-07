package com.kamalkavin96.backend.aws.services.dynamodb;

import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.entity.dynamodb.AwsDynamoDbTableEntity;

import com.kamalkavin96.backend.aws.repository.account.AwsAccountRepository;
import com.kamalkavin96.backend.aws.repository.dynamodb.AwsDynamoDbTableRepository;

import com.kamalkavin96.backend.aws.mapper.dynamodb.AwsDynamoDbTableMapper;
import com.kamalkavin96.backend.aws.dto.response.dynamodb.AwsDynamoDbTableResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import software.amazon.awssdk.services.dynamodb.model.TableDescription;

import java.util.*;

@Service
@RequiredArgsConstructor
public class AwsDynamoDbPersistenceService {

    private final AwsAccountRepository accountRepository;

    private final AwsDynamoDbTableRepository repository;

    private final AwsDynamoDbTableMapper mapper;

    @Transactional
    public AwsDynamoDbTableResponse saveTable(
            Long accountId,
            Long accountVersion,
            String region,
            TableDescription table
    ) {

        lockAccount(accountId, accountVersion);

        return mapper.toResponse(
                upsert(accountId, region, table)
        );
    }

    @Transactional
    public int saveTables(
            Long accountId,
            Long accountVersion,
            String region,
            List<TableDescription> tables,
            boolean removeMissing
    ) {

        lockAccount(accountId, accountVersion);

        Set<String> remoteNames =
                new HashSet<>();

        for (TableDescription table : tables) {

            upsert(accountId, region, table);

            remoteNames.add(table.tableName());
        }

        if (removeMissing) {

            List<AwsDynamoDbTableEntity> missing =
                    repository
                            .findByAccountIdAndRegionOrderByTableNameAsc(
                                    accountId,
                                    region
                            )
                            .stream()
                            .filter(table ->
                                    !remoteNames.contains(
                                            table.getTableName()
                                    )
                            )
                            .toList();

            repository.deleteAll(missing);
        }

        return tables.size();
    }

    @Transactional
    public void removeTable(
            Long accountId,
            Long accountVersion,
            String region,
            String tableName
    ) {

        lockAccount(accountId, accountVersion);

        repository.deleteByAccountIdAndRegionAndTableName(
                accountId,
                region,
                tableName
        );
    }

    private AwsDynamoDbTableEntity upsert(
            Long accountId,
            String region,
            TableDescription table
    ) {

        AwsDynamoDbTableEntity entity =
                repository
                        .findByAccountIdAndRegionAndTableName(
                                accountId,
                                region,
                                table.tableName()
                        )
                        .orElseGet(AwsDynamoDbTableEntity::new);

        mapper.updateEntity(
                entity,
                accountId,
                region,
                table
        );

        return repository.save(entity);
    }

    private void lockAccount(
            Long accountId,
            Long expectedVersion
    ) {

        AwsAccountEntity account =
                accountRepository.findByIdForUpdate(accountId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "AWS account not found"
                                )
                        );

        if (!Objects.equals(
                account.getVersion(),
                expectedVersion
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "AWS account configuration changed. Please retry."
            );
        }
    }
}