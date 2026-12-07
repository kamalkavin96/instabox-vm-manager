package com.kamalkavin96.backend.aws.entity.account;

import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.kamalkavin96.backend.aws.enums.AwsAuthenticationType;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(
    name = "aws_accounts",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_aws_account_number",
            columnNames = "account_number"
        )
    },
    indexes = {
        @Index(
            name = "idx_aws_account_region",
            columnList = "default_region"
        )
    }
)
public class AwsAccountEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String accountName;

    @Column(name = "account_number", nullable = false, length = 12)
    private String accountNumber;

    @Column(length = 2048)
    private String principalArn;

    private String principalId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AwsAuthenticationType authenticationType;

    @Column(name = "default_region", nullable = false)
    private String defaultRegion;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedAccessKeyId;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedSecretAccessKey;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedSessionToken;

    @Column(length = 2048)
    private String roleArn;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedExternalId;

    private OffsetDateTime credentialExpiresAt;

    @Column(nullable = false)
    private boolean credentialsVerified;

    private OffsetDateTime verifiedAt;

    private OffsetDateTime syncedAt;

    private OffsetDateTime createdAt;

    private OffsetDateTime updatedAt;

    @Version
    private Long version;
}