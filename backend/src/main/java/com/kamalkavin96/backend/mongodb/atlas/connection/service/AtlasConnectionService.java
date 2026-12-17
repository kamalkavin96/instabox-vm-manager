package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionCreateRequest;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionUpdateRequest;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionResponse;

import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;
import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;
import com.kamalkavin96.backend.mongodb.atlas.connection.mapper.AtlasConnectionMapper;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.sync.AtlasSyncCoordinator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasConnectionService {

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    private final AtlasConnectionMapper connectionMapper;

    private final AtlasConnectionPersistenceService persistenceService;

    private final AtlasSyncCoordinator syncCoordinator;

    // ==================================================
    // LIST CLUSTER CONNECTIONS
    // ==================================================

    public List<AtlasConnectionResponse> getConnections(
            UUID clusterId) {

        requireCluster(clusterId);

        return connectionRepository
                .findAllByClusterIdOrderByDefaultConnectionDescConnectionNameAsc(
                        clusterId)
                .stream()
                .map(connectionMapper::toResponse)
                .toList();
    }

    // ==================================================
    // GET CONNECTION DETAILS
    // ==================================================

    public AtlasConnectionResponse getConnection(
            UUID connectionId) {

        return connectionMapper.toResponse(

                requireConnection(connectionId));
    }

    // ==================================================
    // CREATE CONNECTION
    // ==================================================

    public AtlasConnectionResponse createConnection(

            UUID clusterId,

            AtlasConnectionCreateRequest request) {

        AtlasClusterEntity cluster = requireCluster(clusterId);

        UUID accountId = cluster.getAccountId();

        return syncCoordinator.execute(

                accountId,

                () -> persistenceService.createConnection(

                        accountId,

                        clusterId,

                        request));
    }

    // ==================================================
    // UPDATE CONNECTION
    // ==================================================

    public AtlasConnectionResponse updateConnection(

            UUID connectionId,

            AtlasConnectionUpdateRequest request) {

        AtlasClusterConnectionEntity connection = requireConnection(connectionId);

        UUID accountId = connection.getAccountId();

        return syncCoordinator.execute(

                accountId,

                () -> persistenceService.updateConnection(

                        accountId,

                        connectionId,

                        request));
    }

    // ==================================================
    // SET DEFAULT CONNECTION
    // ==================================================

    public AtlasConnectionResponse setDefaultConnection(
            UUID connectionId) {

        AtlasClusterConnectionEntity connection = requireConnection(connectionId);

        UUID accountId = connection.getAccountId();

        return syncCoordinator.execute(

                accountId,

                () -> persistenceService.setDefaultConnection(

                        accountId,

                        connectionId));
    }

    // ==================================================
    // DELETE CONNECTION
    // ==================================================

    public AtlasDeleteResponse deleteConnection(
            UUID connectionId) {

        AtlasClusterConnectionEntity connection = requireConnection(connectionId);

        UUID accountId = connection.getAccountId();

        return syncCoordinator.execute(

                accountId,

                () -> persistenceService.deleteConnection(

                        accountId,

                        connectionId));
    }

    // ==================================================
    // REQUIRE CLUSTER
    // ==================================================

    private AtlasClusterEntity requireCluster(
            UUID clusterId) {

        return clusterRepository.findById(clusterId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas cluster",

                                clusterId));
    }

    // ==================================================
    // REQUIRE CONNECTION
    // ==================================================

    private AtlasClusterConnectionEntity requireConnection(
            UUID connectionId) {

        return connectionRepository.findById(connectionId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas connection",

                                connectionId));
    }
}