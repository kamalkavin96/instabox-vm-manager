package com.kamalkavin96.backend.aws.repository.dynamodb;

import com.kamalkavin96.backend.aws.entity.dynamodb.AwsDynamoDbTableEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AwsDynamoDbTableRepository
        extends JpaRepository<AwsDynamoDbTableEntity, Long> {

    List<AwsDynamoDbTableEntity>
    findAllByOrderByTableNameAsc();

    List<AwsDynamoDbTableEntity>
    findByAccountIdOrderByTableNameAsc(Long accountId);

    List<AwsDynamoDbTableEntity>
    findByAccountIdAndRegionOrderByTableNameAsc(
            Long accountId,
            String region
    );

    List<AwsDynamoDbTableEntity>
    findByTableStatusOrderByTableNameAsc(String tableStatus);

    Optional<AwsDynamoDbTableEntity>
    findByAccountIdAndRegionAndTableName(
            Long accountId,
            String region,
            String tableName
    );

    long countByAccountId(Long accountId);

    void deleteByAccountId(Long accountId);

    void deleteByAccountIdAndRegionAndTableName(
            Long accountId,
            String region,
            String tableName
    );
}