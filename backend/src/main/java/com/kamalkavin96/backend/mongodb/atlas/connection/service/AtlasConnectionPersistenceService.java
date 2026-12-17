package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionCreateRequest;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionUpdateRequest;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionResponse;

import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;

import com.kamalkavin96.backend.mongodb.atlas.connection.mapper.AtlasConnectionMapper;
import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;

import com.kamalkavin96.backend.mongodb.atlas.security.AtlasEncryptionService;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasConnectionPersistenceService {

        private final AtlasClusterRepository clusterRepository;

        private final AtlasClusterConnectionRepository connectionRepository;

        private final AtlasConnectionMapper connectionMapper;

        private final AtlasConnectionValidator connectionValidator;

        private final AtlasEncryptionService encryptionService;

        // ==================================================
        // CREATE CONNECTION
        // ==================================================

        @Transactional
        public AtlasConnectionResponse createConnection(

                        UUID accountId,

                        UUID clusterId,

                        AtlasConnectionCreateRequest request) {

                AtlasClusterEntity cluster = clusterRepository.findByIdAndAccountId(
                                clusterId,
                                accountId).orElseThrow(
                                                () -> new AtlasResourceNotFoundException(
                                                                "Atlas cluster",
                                                                clusterId));

                String connectionName = normalize(request.connectionName());

                if (connectionName == null) {

                        throw new AtlasValidationException(
                                        "Connection name is required");
                }

                if (connectionRepository.existsByClusterIdAndConnectionName(
                                clusterId,
                                connectionName)) {

                        throw new AtlasConflictException(
                                        "Connection name already exists in this cluster");
                }

                AtlasClusterConnectionEntity entity = new AtlasClusterConnectionEntity();

                entity.setAccountId(cluster.getAccountId());

                entity.setOrganizationId(cluster.getOrganizationId());

                entity.setProjectId(cluster.getProjectId());

                entity.setClusterId(cluster.getId());

                entity.setConnectionName(connectionName);

                entity.setDescription(normalize(request.description()));

                entity.setConnectionType(request.connectionType());

                entity.setAuthType(request.authType());

                entity.setUsername(normalize(request.username()));

                entity.setHost(normalize(request.host()));

                entity.setPort(request.port());

                entity.setDatabaseName(normalize(request.databaseName()));

                entity.setAuthDatabase(normalize(request.authDatabase()));

                entity.setReplicaSet(normalize(request.replicaSet()));

                entity.setTlsEnabled(
                                request.tlsEnabled() == null
                                                || request.tlsEnabled());

                entity.setConnectionStatus(
                                AtlasConnectionStatus.NOT_TESTED);

                // Resolve connection URI.

                String connectionString = normalize(request.connectionString());

                if (connectionString == null
                                && request.connectionType() == AtlasConnectionType.ATLAS_SRV) {

                        connectionString = normalize(cluster.getSrvConnectionString());
                }

                String password = normalizeSecret(request.password());

                // Validate before storing.

                connectionValidator.validate(
                                entity,
                                connectionString,
                                password);

                // Encrypt sensitive fields.

                entity.setConnectionString(
                                encryptionService.encrypt(connectionString));

                entity.setPassword(
                                encryptionService.encrypt(password));

                // First connection becomes the default.

                boolean makeDefault = Boolean.TRUE.equals(request.defaultConnection())

                                || !connectionRepository
                                                .existsByClusterIdAndDefaultConnectionTrue(
                                                                clusterId);

                if (makeDefault) {

                        connectionRepository.clearDefaultConnection(
                                        clusterId);
                }

                entity.setDefaultConnection(makeDefault);

                return connectionMapper.toResponse(
                                connectionRepository.saveAndFlush(entity));
        }

        // ==================================================
        // UPDATE CONNECTION
        // ==================================================

        @Transactional
        public AtlasConnectionResponse updateConnection(

                        UUID accountId,

                        UUID connectionId,

                        AtlasConnectionUpdateRequest request) {

                AtlasClusterConnectionEntity entity = requireConnection(
                                accountId,
                                connectionId);

                // Switch default safely before modifying the entity.

                if (Boolean.TRUE.equals(request.defaultConnection())
                                && !entity.isDefaultConnection()) {

                        UUID clusterId = entity.getClusterId();

                        connectionRepository.clearDefaultConnection(
                                        clusterId);

                        // Bulk update clears the persistence context.

                        entity = requireConnection(
                                        accountId,
                                        connectionId);

                        entity.setDefaultConnection(true);
                }

                if (Boolean.FALSE.equals(request.defaultConnection())
                                && entity.isDefaultConnection()) {

                        throw new AtlasValidationException(
                                        "Select another default connection instead");
                }

                // Capture the original configuration.

                String originalConnectionString = encryptionService.decrypt(
                                entity.getConnectionString());

                String originalPassword = encryptionService.decrypt(
                                entity.getPassword());

                ConnectionConfiguration originalConfiguration = configuration(
                                entity,
                                originalConnectionString,
                                originalPassword);

                // Update profile name.

                if (request.connectionName() != null) {

                        String name = normalize(
                                        request.connectionName());

                        if (name == null) {

                                throw new AtlasValidationException(
                                                "Connection name cannot be empty");
                        }

                        if (connectionRepository
                                        .existsByClusterIdAndConnectionNameAndIdNot(

                                                        entity.getClusterId(),
                                                        name,
                                                        connectionId)) {

                                throw new AtlasConflictException(
                                                "Connection name already exists in this cluster");
                        }

                        entity.setConnectionName(name);
                }

                if (request.description() != null) {

                        entity.setDescription(
                                        normalize(request.description()));
                }

                // Connection type.

                if (request.connectionType() != null) {

                        entity.setConnectionType(
                                        request.connectionType());
                }

                if (request.authType() != null) {

                        entity.setAuthType(
                                        request.authType());
                }

                // Connection credentials.

                String connectionString = request.connectionString() == null

                                ? originalConnectionString

                                : normalize(request.connectionString());

                String password = request.password() == null

                                ? originalPassword

                                : normalizeSecret(request.password());

                if (request.username() != null) {

                        entity.setUsername(
                                        normalize(request.username()));
                }

                if (request.host() != null) {

                        entity.setHost(
                                        normalize(request.host()));
                }

                if (request.port() != null) {

                        entity.setPort(
                                        request.port());
                }

                if (request.databaseName() != null) {

                        entity.setDatabaseName(
                                        normalize(request.databaseName()));
                }

                if (request.authDatabase() != null) {

                        entity.setAuthDatabase(
                                        normalize(request.authDatabase()));
                }

                if (request.replicaSet() != null) {

                        entity.setReplicaSet(
                                        normalize(request.replicaSet()));
                }

                if (request.tlsEnabled() != null) {

                        entity.setTlsEnabled(
                                        request.tlsEnabled());
                }

                // Remove fields that do not apply to the selected type.

                if (entity.getConnectionType() == AtlasConnectionType.HOST_PORT) {

                        connectionString = null;

                } else {

                        entity.setHost(null);

                        entity.setPort(null);
                }

                // Remove separate credentials when authentication changes.

                if (entity.getAuthType() == AtlasDatabaseAuthType.NONE
                                || entity.getAuthType() == AtlasDatabaseAuthType.URI_EMBEDDED) {

                        entity.setUsername(null);

                        password = null;
                }

                // Use the discovered Atlas URI when required.

                if (entity.getConnectionType() == AtlasConnectionType.ATLAS_SRV
                                && connectionString == null) {

                        AtlasClusterEntity cluster = clusterRepository.findByIdAndAccountId(

                                        entity.getClusterId(),
                                        accountId

                        ).orElseThrow(
                                        () -> new AtlasResourceNotFoundException(
                                                        "Parent Atlas cluster not found"));

                        connectionString = normalize(cluster.getSrvConnectionString());
                }

                // Validate final configuration.

                connectionValidator.validate(

                                entity,
                                connectionString,
                                password);

                // Only replace encrypted values when changed.

                if (!Objects.equals(
                                originalConnectionString,
                                connectionString)) {

                        entity.setConnectionString(
                                        encryptionService.encrypt(connectionString));
                }

                if (!Objects.equals(
                                originalPassword,
                                password)) {

                        entity.setPassword(
                                        encryptionService.encrypt(password));
                }

                // Reset test status only when connectivity settings change.

                ConnectionConfiguration updatedConfiguration = configuration(
                                entity,
                                connectionString,
                                password);

                if (!originalConfiguration.equals(updatedConfiguration)) {

                        resetConnectionStatus(entity);
                }

                return connectionMapper.toResponse(
                                connectionRepository.saveAndFlush(entity));
        }

        // ==================================================
        // SET DEFAULT CONNECTION
        // ==================================================

        @Transactional
        public AtlasConnectionResponse setDefaultConnection(

                        UUID accountId,

                        UUID connectionId) {

                AtlasClusterConnectionEntity entity = requireConnection(
                                accountId,
                                connectionId);

                if (entity.isDefaultConnection()) {

                        return connectionMapper.toResponse(entity);
                }

                UUID clusterId = entity.getClusterId();

                connectionRepository.clearDefaultConnection(
                                clusterId);

                entity = requireConnection(
                                accountId,
                                connectionId);

                entity.setDefaultConnection(true);

                return connectionMapper.toResponse(
                                connectionRepository.saveAndFlush(entity));
        }

        // ==================================================
        // DELETE CONNECTION
        // ==================================================

        @Transactional
        public AtlasDeleteResponse deleteConnection(

                        UUID accountId,

                        UUID connectionId) {

                AtlasClusterConnectionEntity entity = requireConnection(
                                accountId,
                                connectionId);

                UUID clusterId = entity.getClusterId();

                boolean wasDefault = entity.isDefaultConnection();

                connectionRepository.delete(entity);

                connectionRepository.flush();

                // Promote another connection when deleting the default.

                if (wasDefault) {

                        connectionRepository
                                        .findAllByClusterIdOrderByDefaultConnectionDescConnectionNameAsc(
                                                        clusterId)
                                        .stream()
                                        .findFirst()
                                        .ifPresent(next -> {

                                                next.setDefaultConnection(true);

                                                connectionRepository.saveAndFlush(next);
                                        });
                }

                return AtlasDeleteResponse.of(

                                connectionId,

                                "CONNECTION",

                                0,
                                0,
                                0,
                                0,
                                1);
        }

        // ==================================================
        // REQUIRE CONNECTION
        // ==================================================

        private AtlasClusterConnectionEntity requireConnection(

                        UUID accountId,

                        UUID connectionId) {

                return connectionRepository.findByIdAndAccountId(

                                connectionId,
                                accountId

                ).orElseThrow(

                                () -> new AtlasResourceNotFoundException(
                                                "Atlas connection",
                                                connectionId));
        }

        // ==================================================
        // RESET CONNECTION TEST STATUS
        // ==================================================

        private void resetConnectionStatus(
                        AtlasClusterConnectionEntity entity) {

                entity.setConnectionStatus(
                                AtlasConnectionStatus.NOT_TESTED);

                entity.setConnectionError(null);

                entity.setLastTestedAt(null);
        }

        // ==================================================
        // CAPTURE CONNECTION CONFIGURATION
        // ==================================================

        private ConnectionConfiguration configuration(

                        AtlasClusterConnectionEntity entity,

                        String connectionString,

                        String password) {

                return new ConnectionConfiguration(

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

        private String normalize(String value) {

                if (value == null || value.isBlank()) {

                        return null;
                }

                return value.trim();
        }

        private String normalizeSecret(String value) {

                if (value == null || value.isEmpty()) {

                        return null;
                }

                // Never trim passwords.

                return value;
        }

        private record ConnectionConfiguration(

                        AtlasConnectionType connectionType,

                        AtlasDatabaseAuthType authType,

                        String connectionString,

                        String username,

                        String password,

                        String host,

                        Integer port,

                        String databaseName,

                        String authDatabase,

                        String replicaSet,

                        boolean tlsEnabled

        ) {

                @Override
                public String toString() {

                        return "ConnectionConfiguration[REDACTED]";
                }
        }

        // ==================================================
        // START CONNECTION TEST
        // ==================================================

        @Transactional
        public void startConnectionTest(

                        UUID accountId,

                        UUID connectionId) {

                AtlasClusterConnectionEntity entity = requireConnection(

                                accountId,

                                connectionId);

                entity.setConnectionStatus(
                                AtlasConnectionStatus.TESTING);

                entity.setConnectionError(null);

                connectionRepository.saveAndFlush(entity);
        }

        // ==================================================
        // COMPLETE CONNECTION TEST
        // ==================================================

        @Transactional
        public void completeConnectionTest(

                        UUID accountId,

                        UUID connectionId,

                        AtlasConnectionStatus status,

                        String safeMessage,

                        Instant testedAt) {

                AtlasClusterConnectionEntity entity = requireConnection(

                                accountId,

                                connectionId);

                entity.setConnectionStatus(status);

                entity.setLastTestedAt(testedAt);

                entity.setConnectionError(

                                status == AtlasConnectionStatus.CONNECTED

                                                ? null

                                                : safeMessage);

                connectionRepository.saveAndFlush(entity);
        }
}