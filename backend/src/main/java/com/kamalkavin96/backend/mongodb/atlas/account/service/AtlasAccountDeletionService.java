package com.kamalkavin96.backend.mongodb.atlas.account.service;

import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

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
public class AtlasAccountDeletionService {

    private final AtlasAccountRepository accountRepository;

    private final AtlasOrganizationRepository organizationRepository;

    private final AtlasProjectRepository projectRepository;

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    @Transactional
    public AtlasDeleteResponse deleteLocalAccount(
            UUID accountId) {

        if (!accountRepository.existsById(accountId)) {

            throw new AtlasResourceNotFoundException(

                    "Atlas account",

                    accountId);
        }

        // 1. Delete saved connection profiles.

        long deletedConnections = connectionRepository.deleteAllByAccountId(
                accountId);

        // 2. Delete clusters.

        long deletedClusters = clusterRepository.deleteAllByAccountId(
                accountId);

        // 3. Delete projects.

        long deletedProjects = projectRepository.deleteAllByAccountId(
                accountId);

        // 4. Delete organizations.

        long deletedOrganizations = organizationRepository.deleteAllByAccountId(
                accountId);

        // 5. Delete account.

        accountRepository.deleteById(accountId);

        accountRepository.flush();

        return AtlasDeleteResponse.of(

                accountId,

                "ACCOUNT",

                1,

                deletedOrganizations,

                deletedProjects,

                deletedClusters,

                deletedConnections);
    }
}