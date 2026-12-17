package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasMongoConnectionConfiguration;
import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;
import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.security.AtlasEncryptionService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasMongoConnectionResolver {

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    private final AtlasEncryptionService encryptionService;

    private final AtlasConnectionValidator connectionValidator;

    // ==================================================
    // RESOLVE CONNECTION BY ID
    // ==================================================

    public AtlasMongoConnectionConfiguration resolveConnection(
            UUID connectionId) {

        AtlasClusterConnectionEntity entity = connectionRepository.findById(connectionId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas connection",

                                connectionId));

        return resolve(entity);
    }

    // ==================================================
    // RESOLVE DEFAULT CLUSTER CONNECTION
    // ==================================================

    public AtlasMongoConnectionConfiguration resolveDefaultConnection(
            UUID clusterId) {

        if (!clusterRepository.existsById(clusterId)) {

            throw new AtlasResourceNotFoundException(

                    "Atlas cluster",

                    clusterId);
        }

        AtlasClusterConnectionEntity entity = connectionRepository
                .findByClusterIdAndDefaultConnectionTrue(
                        clusterId)
                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(
                                "Default connection is not configured"));

        return resolve(entity);
    }

    // ==================================================
    // RESOLVE ENTITY CONFIGURATION
    // ==================================================

    public AtlasMongoConnectionConfiguration resolve(
            AtlasClusterConnectionEntity entity) {

        String connectionString = encryptionService.decrypt(
                entity.getConnectionString());

        String password = encryptionService.decrypt(
                entity.getPassword());

        // Revalidate saved configuration.

        connectionValidator.validate(

                entity,

                connectionString,

                password);

        return new AtlasMongoConnectionConfiguration(

                entity.getId(),

                entity.getAccountId(),

                entity.getOrganizationId(),

                entity.getProjectId(),

                entity.getClusterId(),

                entity.getConnectionName(),

                entity.getConnectionType(),

                entity.getAuthType(),

                connectionString,

                entity.getUsername(),

                password,

                entity.getHost(),

                entity.getPort(),

                entity.getDatabaseName(),

                entity.getAuthDatabase(),

                entity.getReplicaSet(),

                entity.isTlsEnabled());
    }
}