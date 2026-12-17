package com.kamalkavin96.backend.mongodb.atlas.project.service;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasProjectResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
import com.kamalkavin96.backend.mongodb.atlas.project.mapper.AtlasProjectMapper;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasResourceSyncResult;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasProjectPersistenceService {

    private final AtlasProjectRepository projectRepository;

    private final AtlasOrganizationRepository organizationRepository;

    private final AtlasProjectMapper projectMapper;

    // ==================================================
    // CREATE OR UPDATE PROJECT
    // ==================================================

    @Transactional
    public UpsertResult upsert(

            UUID localOrganizationId,

            AtlasProjectResponse response) {

        AtlasOrganizationEntity organization = requireOrganization(
                localOrganizationId);

        validateRemoteOrganization(

                organization,

                response);

        AtlasProjectEntity project = projectRepository

                .findByAccountIdAndProjectId(

                        organization.getAccountId(),

                        response.id())

                .orElse(null);

        boolean created = project == null;

        if (created) {

            project = new AtlasProjectEntity();

            project.setAccountId(
                    organization.getAccountId());

            project.setOrganizationId(
                    organization.getId());

        } else {

            validateParentReferences(

                    project,

                    organization);
        }

        projectMapper.updateEntity(

                project,

                response);

        AtlasProjectEntity saved = projectRepository.saveAndFlush(project);

        return new UpsertResult(

                saved,

                created

                        ? AtlasResourceSyncResult.createdResult()

                        : AtlasResourceSyncResult.updatedResult());
    }

    // ==================================================
    // FIND PROJECTS BY ORGANIZATION
    // ==================================================

    @Transactional(readOnly = true)
    public List<AtlasProjectEntity> findByOrganizationId(
            UUID organizationId) {

        return projectRepository.findAllByOrganizationId(
                organizationId);
    }

    // ==================================================
    // COMPLETE PROJECT SYNCHRONIZATION
    // ==================================================

    @Transactional
    public void completeSync(

            UUID organizationId,

            UUID projectId,

            AtlasSyncStatus syncStatus,

            String safeMessage) {

        AtlasProjectEntity project = requireProject(

                organizationId,

                projectId);

        project.setSyncStatus(syncStatus);

        project.setSyncError(

                syncStatus == AtlasSyncStatus.SUCCESS

                        ? null

                        : safeMessage);

        projectRepository.save(project);
    }

    // ==================================================
    // MARK PROJECT UNAVAILABLE
    // ==================================================

    @Transactional
    public AtlasResourceSyncResult markUnavailable(

            UUID organizationId,

            UUID projectId) {

        AtlasProjectEntity project = requireProject(

                organizationId,

                projectId);

        project.setResourceStatus(
                AtlasResourceStatus.UNAVAILABLE);

        project.setSyncStatus(
                AtlasSyncStatus.SUCCESS);

        project.setSyncError(null);

        project.setSyncedAt(
                Instant.now());

        projectRepository.save(project);

        return AtlasResourceSyncResult.unavailableResult();
    }

    // ==================================================
    // MARK PROJECT SYNCHRONIZATION FAILED
    // ==================================================

    @Transactional
    public void markFailed(

            UUID organizationId,

            UUID projectId,

            String safeMessage) {

        AtlasProjectEntity project = requireProject(

                organizationId,

                projectId);

        project.setSyncStatus(
                AtlasSyncStatus.FAILED);

        project.setSyncError(safeMessage);

        // Preserve the previous resource status.
        // Preserve the previous successful sync timestamp.

        projectRepository.save(project);
    }

    // ==================================================
    // VALIDATE REMOTE ORGANIZATION
    // ==================================================

    private void validateRemoteOrganization(

            AtlasOrganizationEntity organization,

            AtlasProjectResponse response) {

        if (response == null

                || response.id() == null

                || response.id().isBlank()

                || response.name() == null

                || response.name().isBlank()) {

            throw new AtlasConflictException(
                    "Invalid Atlas project response");
        }

        if (!Objects.equals(

                organization.getOrganizationId(),

                response.orgId())) {

            throw new AtlasConflictException(
                    "Atlas project does not belong to the expected organization");
        }
    }

    // ==================================================
    // VALIDATE LOCAL PARENT REFERENCES
    // ==================================================

    private void validateParentReferences(

            AtlasProjectEntity project,

            AtlasOrganizationEntity organization) {

        if (!Objects.equals(

                project.getAccountId(),

                organization.getAccountId()

        ) || !Objects.equals(

                project.getOrganizationId(),

                organization.getId())) {

            throw new AtlasConflictException(
                    "Atlas project parent references are inconsistent");
        }
    }

    // ==================================================
    // LOAD ORGANIZATION
    // ==================================================

    private AtlasOrganizationEntity requireOrganization(
            UUID organizationId) {

        return organizationRepository.findById(organizationId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas organization",

                                organizationId));
    }

    // ==================================================
    // LOAD PROJECT WITH ORGANIZATION SCOPE
    // ==================================================

    private AtlasProjectEntity requireProject(

            UUID organizationId,

            UUID projectId) {

        return projectRepository

                .findByIdAndOrganizationId(

                        projectId,

                        organizationId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas project",

                                projectId));
    }

    // ==================================================
    // INTERNAL UPSERT RESULT
    // ==================================================

    public record UpsertResult(

            AtlasProjectEntity project,

            AtlasResourceSyncResult result

    ) {
    }
}