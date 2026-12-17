package com.kamalkavin96.backend.mongodb.atlas.organization.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.mapper.AtlasOrganizationMapper;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasResourceSyncResult;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasOrganizationPersistenceService {

    private final AtlasAccountRepository accountRepository;

    private final AtlasOrganizationRepository organizationRepository;

    private final AtlasOrganizationMapper organizationMapper;

    // ==================================================
    // CREATE OR UPDATE ORGANIZATION
    // ==================================================

    @Transactional
    public UpsertResult upsert(

            UUID accountId,

            AtlasOrganizationResponse response) {

        AtlasAccountEntity account = requireAccount(accountId);

        if (!account.isEnabled()) {

            throw new AtlasConflictException(
                    "Atlas account is disabled");
        }

        validateResponse(response);

        AtlasOrganizationEntity organization = organizationRepository

                .findByAccountIdAndOrganizationId(

                        accountId,

                        response.id())

                .orElse(null);

        boolean created = organization == null;

        if (created) {

            organization = new AtlasOrganizationEntity();

            organization.setAccountId(accountId);
        }

        organizationMapper.updateEntity(

                organization,

                response);

        AtlasOrganizationEntity saved = organizationRepository.saveAndFlush(
                organization);

        return new UpsertResult(

                saved,

                created

                        ? AtlasResourceSyncResult.createdResult()

                        : AtlasResourceSyncResult.updatedResult());
    }

    // ==================================================
    // FIND ORGANIZATIONS BY ACCOUNT
    // ==================================================

    @Transactional(readOnly = true)
    public List<AtlasOrganizationEntity> findByAccountId(
            UUID accountId) {

        return organizationRepository.findAllByAccountId(
                accountId);
    }

    // ==================================================
    // COMPLETE ORGANIZATION SYNCHRONIZATION
    // ==================================================

    @Transactional
    public void completeSync(

            UUID accountId,

            UUID organizationId,

            AtlasSyncStatus syncStatus,

            String safeMessage) {

        AtlasOrganizationEntity organization = requireOrganization(

                accountId,

                organizationId);

        organization.setSyncStatus(syncStatus);

        organization.setSyncError(

                syncStatus == AtlasSyncStatus.SUCCESS

                        ? null

                        : safeMessage);

        organizationRepository.save(organization);
    }

    // ==================================================
    // MARK ORGANIZATION UNAVAILABLE
    // ==================================================

    @Transactional
    public AtlasResourceSyncResult markUnavailable(

            UUID accountId,

            UUID organizationId) {

        AtlasOrganizationEntity organization = requireOrganization(

                accountId,

                organizationId);

        organization.setResourceStatus(
                AtlasResourceStatus.UNAVAILABLE);

        organization.setSyncStatus(
                AtlasSyncStatus.SUCCESS);

        organization.setSyncError(null);

        organization.setSyncedAt(
                Instant.now());

        organizationRepository.save(organization);

        return AtlasResourceSyncResult.unavailableResult();
    }

    // ==================================================
    // MARK ORGANIZATION SYNCHRONIZATION FAILED
    // ==================================================

    @Transactional
    public void markFailed(

            UUID accountId,

            UUID organizationId,

            String safeMessage) {

        AtlasOrganizationEntity organization = requireOrganization(

                accountId,

                organizationId);

        organization.setSyncStatus(
                AtlasSyncStatus.FAILED);

        organization.setSyncError(safeMessage);

        // Preserve existing resource status.
        // Preserve the previous successful sync timestamp.

        organizationRepository.save(organization);
    }

    // ==================================================
    // VALIDATE REMOTE RESPONSE
    // ==================================================

    private void validateResponse(
            AtlasOrganizationResponse response) {

        if (response == null

                || response.id() == null

                || response.id().isBlank()

                || response.name() == null

                || response.name().isBlank()) {

            throw new AtlasConflictException(
                    "Invalid Atlas organization response");
        }
    }

    // ==================================================
    // LOAD ACCOUNT
    // ==================================================

    private AtlasAccountEntity requireAccount(
            UUID accountId) {

        return accountRepository.findById(accountId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas account",

                                accountId));
    }

    // ==================================================
    // LOAD ORGANIZATION WITH ACCOUNT SCOPE
    // ==================================================

    private AtlasOrganizationEntity requireOrganization(

            UUID accountId,

            UUID organizationId) {

        return organizationRepository

                .findByIdAndAccountId(

                        organizationId,

                        accountId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas organization",

                                organizationId));
    }

    // ==================================================
    // INTERNAL UPSERT RESULT
    // ==================================================

    public record UpsertResult(

            AtlasOrganizationEntity organization,

            AtlasResourceSyncResult result

    ) {
    }
}