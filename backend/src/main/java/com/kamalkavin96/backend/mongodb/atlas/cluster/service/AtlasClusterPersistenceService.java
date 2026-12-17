package com.kamalkavin96.backend.mongodb.atlas.cluster.service;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasDeploymentResponse;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.cluster.mapper.AtlasClusterMapper;
import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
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
public class AtlasClusterPersistenceService {

    private final AtlasClusterRepository clusterRepository;

    private final AtlasProjectRepository projectRepository;

    private final AtlasClusterMapper clusterMapper;

    // ==================================================
    // CREATE OR UPDATE CLUSTER
    // ==================================================

    @Transactional
    public AtlasResourceSyncResult upsert(

            UUID localProjectId,

            AtlasDeploymentResponse deployment) {

        AtlasProjectEntity project = requireProject(localProjectId);

        if (!Objects.equals(

                project.getProjectId(),

                deployment.groupId())) {

            throw new AtlasConflictException(
                    "Atlas deployment does not belong to the expected project");
        }

        AtlasClusterEntity cluster = clusterRepository

                .findByAccountIdAndProjectIdAndClusterName(

                        project.getAccountId(),

                        project.getId(),

                        deployment.name())

                .orElse(null);

        boolean created = cluster == null;

        if (created) {

            cluster = new AtlasClusterEntity();

            cluster.setAccountId(
                    project.getAccountId());

            cluster.setOrganizationId(
                    project.getOrganizationId());

            cluster.setProjectId(
                    project.getId());

        } else {

            validateParentReferences(

                    cluster,

                    project);
        }

        clusterMapper.updateEntity(

                cluster,

                deployment);

        clusterRepository.saveAndFlush(cluster);

        return created

                ? AtlasResourceSyncResult.createdResult()

                : AtlasResourceSyncResult.updatedResult();
    }

    // ==================================================
    // FIND LOCAL CLUSTERS
    // ==================================================

    @Transactional(readOnly = true)
    public List<AtlasClusterEntity> findByProjectId(
            UUID projectId) {

        return clusterRepository.findAllByProjectId(
                projectId);
    }

    // ==================================================
    // MARK CLUSTER UNAVAILABLE
    // ==================================================

    @Transactional
    public AtlasResourceSyncResult markUnavailable(

            UUID projectId,

            UUID clusterId) {

        AtlasClusterEntity cluster = requireCluster(

                projectId,

                clusterId);

        cluster.setResourceStatus(
                AtlasResourceStatus.UNAVAILABLE);

        cluster.setSyncStatus(
                AtlasSyncStatus.SUCCESS);

        cluster.setSyncError(null);

        cluster.setSyncedAt(
                Instant.now());

        clusterRepository.save(cluster);

        return AtlasResourceSyncResult.unavailableResult();
    }

    // ==================================================
    // MARK CLUSTER SYNCHRONIZATION FAILED
    // ==================================================

    @Transactional
    public void markFailed(

            UUID projectId,

            UUID clusterId,

            String safeMessage) {

        AtlasClusterEntity cluster = requireCluster(

                projectId,

                clusterId);

        cluster.setSyncStatus(
                AtlasSyncStatus.FAILED);

        cluster.setSyncError(safeMessage);

        // Preserve the last successful synchronization time.
        // Preserve the existing resource status.

        clusterRepository.save(cluster);
    }

    // ==================================================
    // LOAD PROJECT
    // ==================================================

    private AtlasProjectEntity requireProject(
            UUID projectId) {

        return projectRepository.findById(projectId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas project",

                                projectId));
    }

    // ==================================================
    // LOAD CLUSTER WITH PROJECT SCOPE
    // ==================================================

    private AtlasClusterEntity requireCluster(

            UUID projectId,

            UUID clusterId) {

        return clusterRepository

                .findByIdAndProjectId(

                        clusterId,

                        projectId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas cluster",

                                clusterId));
    }

    // ==================================================
    // VALIDATE LOCAL PARENT REFERENCES
    // ==================================================

    private void validateParentReferences(

            AtlasClusterEntity cluster,

            AtlasProjectEntity project) {

        if (!Objects.equals(

                cluster.getAccountId(),

                project.getAccountId()

        ) || !Objects.equals(

                cluster.getOrganizationId(),

                project.getOrganizationId()

        ) || !Objects.equals(

                cluster.getProjectId(),

                project.getId())) {

            throw new AtlasConflictException(
                    "Invalid Atlas cluster parent references");
        }
    }
}