package com.kamalkavin96.backend.mongodb.atlas.organization.service;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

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
public class AtlasOrganizationDeletionService {

    private final AtlasOrganizationRepository organizationRepository;

    private final AtlasProjectRepository projectRepository;

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    // ==================================================
    // DELETE LOCAL ORGANIZATION
    // ==================================================

    @Transactional
    public AtlasDeleteResponse deleteLocalOrganization(

            UUID accountId,

            UUID organizationId) {

        AtlasOrganizationEntity organization = organizationRepository
                .findByIdAndAccountId(

                        organizationId,

                        accountId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas organization",

                                organizationId));

        // Delete connection profiles.

        long deletedConnections = connectionRepository.deleteAllByOrganizationId(
                organization.getId());

        // Delete clusters.

        long deletedClusters = clusterRepository.deleteAllByOrganizationId(
                organizationId);

        // Delete projects.

        long deletedProjects = projectRepository.deleteAllByOrganizationId(
                organizationId);

        // Delete organization.

        organizationRepository.deleteById(
                organizationId);

        organizationRepository.flush();

        return AtlasDeleteResponse.of(

                organizationId,

                "ORGANIZATION",

                0,

                1,

                deletedProjects,

                deletedClusters,

                deletedConnections);
    }
}