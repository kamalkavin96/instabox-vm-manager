package com.kamalkavin96.backend.mongodb.atlas.project.service;

import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasProjectDeletionService {

    private final AtlasProjectRepository projectRepository;

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    // ==================================================
    // DELETE LOCAL PROJECT
    // ==================================================

    @Transactional
    public AtlasDeleteResponse deleteLocalProject(

            UUID accountId,

            UUID projectId) {

        projectRepository.findByIdAndAccountId(

                projectId,

                accountId

        ).orElseThrow(

                () -> new AtlasResourceNotFoundException(

                        "Atlas project",

                        projectId));

        // 1. Delete saved connection profiles.

        long deletedConnections = connectionRepository.deleteAllByProjectId(
                projectId);

        // 2. Delete clusters.

        long deletedClusters = clusterRepository.deleteAllByProjectId(
                projectId);

        // 3. Delete project.

        projectRepository.deleteById(projectId);

        projectRepository.flush();

        return AtlasDeleteResponse.of(

                projectId,

                "PROJECT",

                0,

                0,

                1,

                deletedClusters,

                deletedConnections);
    }
}