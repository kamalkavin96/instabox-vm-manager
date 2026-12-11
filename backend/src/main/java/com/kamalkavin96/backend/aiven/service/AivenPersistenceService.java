package com.kamalkavin96.backend.aiven.service;

import java.time.Instant;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.Assert;

import com.kamalkavin96.backend.aiven.entity.*;
import com.kamalkavin96.backend.aiven.repository.*;
import com.kamalkavin96.backend.aiven.mapper.*;

import com.kamalkavin96.backend.aiven.security.AivenEncryptionService;

import com.kamalkavin96.backend.aiven.dto.sync.AivenPersistenceResult;

import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot;

import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot.OrganizationSnapshot;

import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot.ProjectSnapshot;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenAccountDetailResponse.UserDetails;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse.OrganizationDetails;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenProjectListResponse.ProjectDetails;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AivenPersistenceService {

    // =========================================================
    // REPOSITORIES
    // =========================================================

    private final AivenAccountRepository accountRepository;

    private final AivenAccountOrganizationRepository accountOrganizationRepository;

    private final AivenOrganizationRepository organizationRepository;

    private final AivenProjectRepository projectRepository;

    // =========================================================
    // MAPPERS
    // =========================================================

    private final AivenAccountMapper accountMapper;

    private final AivenOrganizationMapper organizationMapper;

    private final AivenProjectMapper projectMapper;

    // =========================================================
    // SERVICES
    // =========================================================

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenEncryptionService encryptionService;

    // =========================================================
    // REGISTER ACCOUNT HIERARCHY
    // =========================================================

    @Transactional
    public AivenPersistenceResult saveAccountHierarchy(
            String apiToken,
            AivenSyncSnapshot snapshot) {

        Assert.hasText(apiToken, "API token is required");

        validateAccountSnapshot(snapshot);

        UserDetails account = snapshot.account();

        AivenAccountEntity entity = accountRepository
                .findByUserId(account.getUserId())
                .orElseGet(AivenAccountEntity::new);

        accountMapper.update(entity, account);

        entity.setEncryptedApiToken(
                encryptionService.encrypt(apiToken));

        accountRepository.save(entity);

        return saveAccountDescendants(
                account.getUserId(),
                snapshot);
    }

    // =========================================================
    // SYNC EXISTING ACCOUNT HIERARCHY
    // =========================================================

    @Transactional
    public AivenPersistenceResult syncAccountHierarchy(
            String userId,
            AivenSyncSnapshot snapshot) {

        Assert.hasText(userId, "User ID is required");

        validateAccountSnapshot(snapshot);

        if (!Objects.equals(
                userId,
                snapshot.account().getUserId())) {

            throw new IllegalStateException(
                    "Aiven account identity mismatch");
        }

        AivenAccountEntity entity = requireAccount(userId);

        accountMapper.update(
                entity,
                snapshot.account());

        // Existing encrypted API token is preserved.

        accountRepository.save(entity);

        return saveAccountDescendants(
                userId,
                snapshot);
    }

    // =========================================================
    // SYNC PARTICULAR ORGANIZATION
    // =========================================================

    @Transactional
    public AivenPersistenceResult syncOrganizationHierarchy(
            String userId,
            String organizationId,
            OrganizationSnapshot snapshot) {

        Assert.hasText(userId, "User ID is required");

        Assert.hasText(
                organizationId,
                "Organization ID is required");

        validateOrganizationSnapshot(snapshot);

        if (!Objects.equals(
                organizationId,
                snapshot.organization().getOrganizationId())) {

            throw new IllegalStateException(
                    "Aiven organization identity mismatch");
        }

        requireAccount(userId);

        requireOrganization(organizationId);

        requireOrganizationAccess(
                userId,
                organizationId);

        return saveOrganizationData(
                userId,
                snapshot);
    }

    // =========================================================
    // SYNC PARTICULAR PROJECT
    // =========================================================

    @Transactional
    public AivenPersistenceResult syncProjectHierarchy(
            String userId,
            String organizationId,
            String projectId,
            ProjectSnapshot snapshot) {

        Assert.hasText(userId, "User ID is required");

        Assert.hasText(
                organizationId,
                "Organization ID is required");

        Assert.hasText(
                projectId,
                "Project ID is required");

        validateProjectSnapshot(snapshot);

        if (!Objects.equals(
                projectId,
                snapshot.project().getProjectId())) {

            throw new IllegalStateException(
                    "Aiven project identity mismatch");
        }

        requireAccount(userId);

        requireOrganization(organizationId);

        requireOrganizationAccess(
                userId,
                organizationId);

        AivenProjectEntity existingProject = requireProject(projectId);

        if (!Objects.equals(
                organizationId,
                existingProject.getOrganizationId())) {

            throw new IllegalStateException(
                    "Project does not belong to the organization");
        }

        return saveProjectData(
                organizationId,
                snapshot);
    }

    // =========================================================
    // SAVE ACCOUNT DESCENDANTS
    // =========================================================

    private AivenPersistenceResult saveAccountDescendants(
            String userId,
            AivenSyncSnapshot snapshot) {

        AivenPersistenceResult result = new AivenPersistenceResult(
                1,
                0,
                0,
                0);

        for (OrganizationSnapshot organization : snapshot.organizations()) {

            AivenPersistenceResult organizationResult = saveOrganizationData(
                    userId,
                    organization);

            result = result.merge(organizationResult);
        }

        log.debug(
                "Persisted account hierarchy: {}. "
                        + "Organizations: {}, Projects: {}, Services: {}",
                userId,
                result.organizations(),
                result.projects(),
                result.services());

        return result;
    }

    // =========================================================
    // SAVE ORGANIZATION DATA
    // =========================================================

    private AivenPersistenceResult saveOrganizationData(
            String userId,
            OrganizationSnapshot snapshot) {

        validateOrganizationSnapshot(snapshot);

        OrganizationDetails dto = snapshot.organization();

        String organizationId = dto.getOrganizationId();

        AivenOrganizationEntity entity = organizationRepository
                .findByOrganizationId(organizationId)
                .orElseGet(
                        AivenOrganizationEntity::new);

        organizationMapper.update(
                entity,
                dto);

        organizationRepository.save(entity);

        saveAccountOrganizationAccess(
                userId,
                organizationId);

        AivenPersistenceResult result = new AivenPersistenceResult(
                0,
                1,
                0,
                0);

        for (ProjectSnapshot project : snapshot.projects()) {

            AivenPersistenceResult projectResult = saveProjectData(
                    organizationId,
                    project);

            result = result.merge(projectResult);
        }

        return result;
    }

    // =========================================================
    // SAVE ACCOUNT ORGANIZATION ACCESS
    // =========================================================

    private void saveAccountOrganizationAccess(
            String userId,
            String organizationId) {

        AivenAccountOrganizationEntity entity = accountOrganizationRepository
                .findByUserIdAndOrganizationId(
                        userId,
                        organizationId)
                .orElseGet(
                        AivenAccountOrganizationEntity::new);

        entity.setUserId(userId);

        entity.setOrganizationId(organizationId);

        entity.setSyncedAt(Instant.now());

        accountOrganizationRepository.save(entity);
    }

    // =========================================================
    // SAVE PROJECT DATA
    // =========================================================

    private AivenPersistenceResult saveProjectData(
            String organizationId,
            ProjectSnapshot snapshot) {

        validateProjectSnapshot(snapshot);

        ProjectDetails dto = snapshot.project();

        String projectId = dto.getProjectId();

        AivenProjectEntity entity = projectRepository
                .findByProjectId(projectId)
                .orElseGet(AivenProjectEntity::new);

        if (entity.getOrganizationId() != null
                && !Objects.equals(
                        entity.getOrganizationId(),
                        organizationId)) {

            throw new IllegalStateException(
                    "Project organization mismatch: " + projectId);
        }

        projectMapper.update(
                entity,
                organizationId,
                dto);

        projectRepository.save(entity);

        servicePersistenceService.saveServices(
                organizationId,
                projectId,
                snapshot.services());

        return new AivenPersistenceResult(
                0,
                0,
                1,
                snapshot.services().size());
    }

    // =========================================================
    // ACCOUNT VALIDATION
    // =========================================================

    private AivenAccountEntity requireAccount(String userId) {

        return accountRepository
                .findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException(
                        "Aiven account not found: " + userId));
    }

    // =========================================================
    // ORGANIZATION VALIDATION
    // =========================================================

    private AivenOrganizationEntity requireOrganization(
            String organizationId) {

        return organizationRepository
                .findByOrganizationId(organizationId)
                .orElseThrow(() -> new IllegalStateException(
                        "Aiven organization not found: "
                                + organizationId));
    }

    // =========================================================
    // PROJECT VALIDATION
    // =========================================================

    private AivenProjectEntity requireProject(String projectId) {

        return projectRepository
                .findByProjectId(projectId)
                .orElseThrow(() -> new IllegalStateException(
                        "Aiven project not found: " + projectId));
    }

    // =========================================================
    // ACCOUNT ORGANIZATION ACCESS VALIDATION
    // =========================================================

    private void requireOrganizationAccess(
            String userId,
            String organizationId) {

        accountOrganizationRepository
                .findByUserIdAndOrganizationId(
                        userId,
                        organizationId)
                .orElseThrow(() -> new IllegalStateException(
                        "Account has no registered organization access"));
    }

    // =========================================================
    // SNAPSHOT VALIDATION
    // =========================================================

    private void validateAccountSnapshot(
            AivenSyncSnapshot snapshot) {

        Assert.notNull(
                snapshot,
                "Account snapshot is required");

        Assert.notNull(
                snapshot.account(),
                "Account details are required");

        Assert.hasText(
                snapshot.account().getUserId(),
                "Account user ID is required");

        Assert.notNull(
                snapshot.organizations(),
                "Organization list is required");
    }

    private void validateOrganizationSnapshot(
            OrganizationSnapshot snapshot) {

        Assert.notNull(
                snapshot,
                "Organization snapshot is required");

        Assert.notNull(
                snapshot.organization(),
                "Organization details are required");

        Assert.hasText(
                snapshot.organization().getOrganizationId(),
                "Organization ID is required");

        Assert.notNull(
                snapshot.projects(),
                "Project list is required");
    }

    private void validateProjectSnapshot(
            ProjectSnapshot snapshot) {

        Assert.notNull(
                snapshot,
                "Project snapshot is required");

        Assert.notNull(
                snapshot.project(),
                "Project details are required");

        Assert.hasText(
                snapshot.project().getProjectId(),
                "Project ID is required");

        Assert.notNull(
                snapshot.services(),
                "Service list is required");
    }
}