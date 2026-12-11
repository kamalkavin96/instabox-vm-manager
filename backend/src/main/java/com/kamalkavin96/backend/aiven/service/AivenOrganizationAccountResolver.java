package com.kamalkavin96.backend.aiven.service;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.util.Assert;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.exception.AivenException;

import com.kamalkavin96.backend.aiven.entity
        .AivenAccountOrganizationEntity;

import com.kamalkavin96.backend.aiven.repository
        .AivenAccountOrganizationRepository;

import com.kamalkavin96.backend.aiven.repository
        .AivenOrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AivenOrganizationAccountResolver {

    private final AivenAccountOrganizationRepository
            accountOrganizationRepository;

    private final AivenOrganizationRepository
            organizationRepository;

    private final AivenAccountTokenService
            accountTokenService;

    public String resolveAccount(String organizationId) {

        return findAvailableAccounts(organizationId)

                .stream()

                .findFirst()

                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.NO_AVAILABLE_ACCOUNT
                ));
    }

    public List<String> findAvailableAccounts(
            String organizationId
    ) {

        Assert.hasText(
                organizationId,
                "Organization ID is required"
        );

        if (!organizationRepository.existsByOrganizationId(
                organizationId
        )) {

            throw new AivenException(
                    AivenErrorCode.ORGANIZATION_NOT_FOUND
            );
        }

        return accountOrganizationRepository

                .findAllByOrganizationId(organizationId)

                .stream()

                .filter(Objects::nonNull)

                .sorted(
                        Comparator.comparing(

                                AivenAccountOrganizationEntity
                                        ::getSyncedAt,

                                Comparator.nullsLast(
                                        Comparator.reverseOrder()
                                )
                        )
                        .thenComparing(
                                AivenAccountOrganizationEntity
                                        ::getUserId
                        )
                )

                .map(
                        AivenAccountOrganizationEntity::getUserId
                )

                .filter(Objects::nonNull)

                .distinct()

                .filter(accountTokenService::hasToken)

                .toList();
    }

    public void validateAccount(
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

        if (!organizationRepository.existsByOrganizationId(
                organizationId
        )) {

            throw new AivenException(
                    AivenErrorCode.ORGANIZATION_NOT_FOUND
            );
        }

        accountOrganizationRepository

                .findByUserIdAndOrganizationId(
                        userId,
                        organizationId
                )

                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.ORGANIZATION_ACCESS_DENIED
                ));

        if (!accountTokenService.hasToken(userId)) {

            throw new AivenException(
                    AivenErrorCode.TOKEN_NOT_CONFIGURED
            );
        }
    }
}