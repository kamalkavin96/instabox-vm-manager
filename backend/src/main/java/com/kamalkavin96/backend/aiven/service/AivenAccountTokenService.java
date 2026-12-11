package com.kamalkavin96.backend.aiven.service;

import org.springframework.stereotype.Service;
import org.springframework.util.Assert;
import org.springframework.util.StringUtils;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.exception.AivenException;

import com.kamalkavin96.backend.aiven.entity
        .AivenAccountEntity;

import com.kamalkavin96.backend.aiven.repository
        .AivenAccountRepository;

import com.kamalkavin96.backend.aiven.repository
        .AivenAccountOrganizationRepository;

import com.kamalkavin96.backend.aiven.security
        .AivenEncryptionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AivenAccountTokenService {

    private final AivenAccountRepository accountRepository;

    private final AivenAccountOrganizationRepository
            accountOrganizationRepository;

    private final AivenEncryptionService encryptionService;

    public String getToken(String userId) {

        Assert.hasText(
                userId,
                "Account user ID is required"
        );

        AivenAccountEntity account = accountRepository

                .findByUserId(userId)

                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.ACCOUNT_NOT_FOUND
                ));

        return decryptToken(account);
    }

    public String getTokenForOrganization(
            String userId,
            String organizationId
    ) {

        Assert.hasText(
                userId,
                "Account user ID is required"
        );

        Assert.hasText(
                organizationId,
                "Organization ID is required"
        );

        accountOrganizationRepository

                .findByUserIdAndOrganizationId(
                        userId,
                        organizationId
                )

                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.ORGANIZATION_ACCESS_DENIED
                ));

        return getToken(userId);
    }

    public boolean hasToken(String userId) {

        Assert.hasText(
                userId,
                "Account user ID is required"
        );

        return accountRepository

                .findByUserId(userId)

                .map(account ->
                        StringUtils.hasText(
                                account.getEncryptedApiToken()
                        )
                )

                .orElse(false);
    }

    private String decryptToken(
            AivenAccountEntity account
    ) {

        String encryptedToken =
                account.getEncryptedApiToken();

        if (!StringUtils.hasText(encryptedToken)) {

            throw new AivenException(
                    AivenErrorCode.TOKEN_NOT_CONFIGURED
            );
        }

        String token = encryptionService.decrypt(
                encryptedToken
        );

        if (!StringUtils.hasText(token)) {

            throw new AivenException(
                    AivenErrorCode.TOKEN_NOT_CONFIGURED
            );
        }

        return token;
    }
}