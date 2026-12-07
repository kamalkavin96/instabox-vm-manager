package com.kamalkavin96.backend.aws.mapper.account;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aws.dto.response.account.AwsAccountResponse;
import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;

@Component
public class AwsAccountMapper {

    public AwsAccountResponse toResponse(
            AwsAccountEntity entity) {

        return new AwsAccountResponse(

            entity.getId(),

            entity.getAccountName(),

            entity.getAccountNumber(),

            entity.getPrincipalArn(),

            entity.getPrincipalId(),

            entity.getAuthenticationType(),

            entity.getDefaultRegion(),

            entity.getRoleArn(),

            entity.getCredentialExpiresAt(),

            entity.isCredentialsVerified(),

            entity.getVerifiedAt(),

            entity.getSyncedAt(),

            entity.getCreatedAt(),

            entity.getUpdatedAt()
        );
    }
}