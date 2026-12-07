package com.kamalkavin96.backend.aws.entity.dynamodb;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Getter
@Setter
@Table(
        name = "aws_dynamodb_tables",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aws_dynamodb_account_region_table",
                        columnNames = {
                                "account_id",
                                "region",
                                "table_name"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_aws_dynamodb_account",
                        columnList = "account_id"
                ),
                @Index(
                        name = "idx_aws_dynamodb_region",
                        columnList = "region"
                ),
                @Index(
                        name = "idx_aws_dynamodb_status",
                        columnList = "table_status"
                )
        }
)
public class AwsDynamoDbTableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(nullable = false, length = 50)
    private String region;

    @Column(name = "table_id")
    private String tableId;

    @Column(name = "table_name", nullable = false)
    private String tableName;

    @Column(name = "table_arn", length = 2048)
    private String tableArn;

    @Column(name = "table_status")
    private String tableStatus;

    private String billingMode;

    private String tableClass;

    private String partitionKey;

    private String partitionKeyType;

    private String sortKey;

    private String sortKeyType;

    private Long itemCount;

    private Long tableSizeBytes;

    private Long readCapacityUnits;

    private Long writeCapacityUnits;

    private Boolean deletionProtectionEnabled;

    private Boolean streamEnabled;

    private String streamViewType;

    @Column(length = 2048)
    private String streamArn;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> tableDetails;

    private OffsetDateTime awsCreatedAt;

    private OffsetDateTime createdAt;

    private OffsetDateTime updatedAt;

    private OffsetDateTime syncedAt;

    @Version
    private Long version;
}