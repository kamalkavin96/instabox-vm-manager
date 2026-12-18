package com.kamalkavin96.backend.aws.dto.response.account;

import com.kamalkavin96.backend.aws.enums.AwsAuthenticationType;

import java.time.OffsetDateTime;

public record AwsAccountResponse(

        Long id,
        String accountName,
        String accountNumber,
        String principalArn,
        String principalId,
        AwsAuthenticationType authenticationType,
        String defaultRegion,
        String roleArn,
        OffsetDateTime credentialExpiresAt,
        boolean credentialsVerified,
        OffsetDateTime verifiedAt,
        OffsetDateTime syncedAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
    ) {}
