package com.kamalkavin96.backend.mongodb.atlas.cluster.service;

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
public class AtlasClusterDeletionService {

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    // ==================================================
    // DELETE LOCAL CLUSTER
    // ==================================================

    @Transactional
    public AtlasDeleteResponse deleteLocalCluster(

            UUID accountId,
            UUID clusterId) {

        clusterRepository.findByIdAndAccountId(

                clusterId,
                accountId

        ).orElseThrow(

                () -> new AtlasResourceNotFoundException(
                        "Atlas cluster",
                        clusterId));

        // Delete saved connection profiles.

        long deletedConnections = connectionRepository.deleteAllByClusterId(
                clusterId);

        // Delete local cluster.

        clusterRepository.deleteById(clusterId);

        clusterRepository.flush();

        return AtlasDeleteResponse.of(

                clusterId,

                "CLUSTER",

                0, // Accounts
                0, // Organizations
                0, // Projects
                1, // Clusters

                deletedConnections);
    }
}