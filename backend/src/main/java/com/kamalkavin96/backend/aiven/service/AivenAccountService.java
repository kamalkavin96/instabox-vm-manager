package com.kamalkavin96.backend.aiven.service;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.data.domain.Sort;
import org.springframework.util.Assert;
import org.springframework.util.StringUtils;

import com.kamalkavin96.backend.aiven.entity.AivenAccountEntity;

import com.kamalkavin96.backend.aiven.repository.AivenAccountRepository;

import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot;

import com.kamalkavin96.backend.aiven.dto.sync.AivenPersistenceResult;

import com.kamalkavin96.backend.aiven.dto.response.AivenAccountSummaryResponse;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.exception.AivenException;

import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.aiven.entity.AivenAccountOrganizationEntity;

import com.kamalkavin96.backend.aiven.repository.AivenAccountOrganizationRepository;
import com.kamalkavin96.backend.aiven.repository.AivenOrganizationRepository;

import com.kamalkavin96.backend.aiven.dto.response.AivenAccountOrganizationResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AivenAccountService {

        private final AivenAccountRepository accountRepository;

        private final AivenSyncFetchService syncFetchService;

        private final AivenPersistenceService persistenceService;

        private final AivenDeletionService deletionService;

        private final AivenAccountOrganizationRepository accountOrganizationRepository;

        private final AivenOrganizationRepository organizationRepository;

        // =========================================================
        // ADD ACCOUNT
        // =========================================================

        public AivenPersistenceResult addAccount(
                        String apiToken) {

                Assert.hasText(
                                apiToken,
                                "Aiven API token is required");

                // Fetch complete account hierarchy from Aiven.

                AivenSyncSnapshot snapshot = syncFetchService.fetchAccount(apiToken);

                // Persist account and all descendants.

                AivenPersistenceResult result = persistenceService.saveAccountHierarchy(
                                apiToken,
                                snapshot);

                log.info(
                                "Aiven account registration completed: {}",
                                snapshot.account().getUserId());

                return result;
        }

        // =========================================================
        // GET ALL ACCOUNTS
        // =========================================================

        public List<AivenAccountSummaryResponse> getAllAccounts() {

                return accountRepository
                                .findAll(
                                                Sort.by(
                                                                Sort.Direction.DESC,
                                                                "createdAt"))
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        // =========================================================
        // GET ACCOUNT BY USER ID
        // =========================================================

        public AivenAccountSummaryResponse getAccount(
                        String userId) {

                return toResponse(
                                requireAccount(userId));
        }

        // =========================================================
        // GET ACCOUNT BY DATABASE UUID
        // =========================================================

        public AivenAccountSummaryResponse getAccountById(UUID id) {

                Assert.notNull(
                                id,
                                "Account UUID is required");

                AivenAccountEntity entity = accountRepository
                                .findById(id)
                                .orElseThrow(() -> new AivenException(
                                                AivenErrorCode.ACCOUNT_NOT_FOUND));

                return toResponse(entity);
        }

        // =========================================================
        // CHECK ACCOUNT EXISTS
        // =========================================================

        public boolean exists(String userId) {

                Assert.hasText(
                                userId,
                                "Account user ID is required");

                return accountRepository.existsByUserId(userId);
        }

        // =========================================================
        // COUNT ACCOUNTS
        // =========================================================

        public long countAccounts() {

                return accountRepository.count();
        }

        // =========================================================
        // UPDATE ACCOUNT TOKEN
        // =========================================================

        public AivenPersistenceResult updateAccountToken(
                        String userId,
                        String newApiToken) {

                Assert.hasText(
                                userId,
                                "Account user ID is required");

                Assert.hasText(
                                newApiToken,
                                "New API token is required");

                requireAccount(userId);

                // Validate new token and fetch hierarchy.

                AivenSyncSnapshot snapshot = syncFetchService.fetchAccount(newApiToken);

                // Prevent another account's token from being assigned.

                if (snapshot == null
                                || snapshot.account() == null
                                || !Objects.equals(
                                                userId,
                                                snapshot.account().getUserId())) {

                        throw new AivenException(
                                        AivenErrorCode.TOKEN_ACCOUNT_MISMATCH);
                }

                // Update encrypted token and synchronize hierarchy.

                AivenPersistenceResult result = persistenceService.saveAccountHierarchy(
                                newApiToken,
                                snapshot);

                log.info(
                                "Aiven account token updated: {}",
                                userId);

                return result;
        }

        // =========================================================
        // DELETE ACCOUNT
        // =========================================================

        public void deleteAccount(String userId) {

                requireAccount(userId);

                deletionService.deleteAccount(userId);

                log.info(
                                "Aiven account removed from local database: {}",
                                userId);
        }

        // =========================================================
        // REQUIRE ACCOUNT
        // =========================================================

        private AivenAccountEntity requireAccount(
                        String userId) {

                Assert.hasText(
                                userId,
                                "Account user ID is required");

                return accountRepository
                                .findByUserId(userId)
                                .orElseThrow(() -> new AivenException(
                                                AivenErrorCode.ACCOUNT_NOT_FOUND));
        }

        // =========================================================
        // ENTITY TO RESPONSE
        // =========================================================

        private AivenAccountSummaryResponse toResponse(
                        AivenAccountEntity entity) {

                return AivenAccountSummaryResponse.builder()

                                .id(entity.getId())

                                .userId(entity.getUserId())

                                .realName(entity.getRealName())

                                .email(entity.getUser())

                                .state(entity.getState())

                                .tenant(entity.getTenant())

                                .country(entity.getCountry())

                                .department(entity.getDepartment())

                                .jobTitle(entity.getJobTitle())

                                .tokenConfigured(
                                                StringUtils.hasText(
                                                                entity.getEncryptedApiToken()))

                                .createTime(entity.getCreateTime())

                                .createdAt(entity.getCreatedAt())

                                .updatedAt(entity.getUpdatedAt())

                                .build();
        }

        // =========================================================
        // GET ACCOUNT ORGANIZATIONS
        // =========================================================

        @Transactional(readOnly = true)
        public List<AivenAccountOrganizationResponse> getAccountOrganizations(
                        String userId) {

                // Validate account existence.

                requireAccount(userId);

                // Retrieve associated organization IDs.

                List<String> organizationIds = accountOrganizationRepository
                                .findAllByUserId(userId)
                                .stream()
                                .map(AivenAccountOrganizationEntity::getOrganizationId)
                                .filter(StringUtils::hasText)
                                .distinct()
                                .toList();

                if (organizationIds.isEmpty()) {

                        return List.of();

                }

                // Retrieve and map organization details.

                return organizationRepository
                                .findAllByOrganizationIdIn(organizationIds)
                                .stream()
                                .map(entity -> new AivenAccountOrganizationResponse(

                                                entity.getOrganizationId(),

                                                entity.getOrganizationName(),

                                                entity.getAccountId(),

                                                entity.getTier(),

                                                entity.getCreateTime(),

                                                entity.getUpdateTime(),

                                                entity.getSyncedAt()

                                ))
                                .toList();

        }
}