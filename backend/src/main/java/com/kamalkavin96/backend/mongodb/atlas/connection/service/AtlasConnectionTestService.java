package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.connection.client.AtlasMongoClientFactory;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionTestResponse;
import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasMongoConnectionConfiguration;

import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;

import com.kamalkavin96.backend.mongodb.atlas.connection.mapper.AtlasMongoExceptionMapper;

import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.sync.AtlasSyncCoordinator;

import com.mongodb.client.MongoClient;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.bson.Document;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasConnectionTestService {

    private static final String DEFAULT_DATABASE = "admin";

    private final AtlasAccountRepository accountRepository;

    private final AtlasClusterRepository clusterRepository;

    private final AtlasClusterConnectionRepository connectionRepository;

    private final AtlasConnectionPersistenceService persistenceService;

    private final AtlasMongoConnectionResolver connectionResolver;

    private final AtlasMongoClientFactory mongoClientFactory;

    private final AtlasMongoExceptionMapper exceptionMapper;

    private final AtlasSyncCoordinator syncCoordinator;

    // ==================================================
    // TEST INDIVIDUAL CONNECTION
    // ==================================================

    public AtlasConnectionTestResponse testConnection(
            UUID connectionId) {

        AtlasClusterConnectionEntity connection = requireConnection(connectionId);

        UUID accountId = connection.getAccountId();

        return syncCoordinator.execute(

                accountId,

                () -> executeTest(

                        accountId,

                        connectionId));
    }

    // ==================================================
    // TEST DEFAULT CLUSTER CONNECTION
    // ==================================================

    public AtlasConnectionTestResponse testDefaultConnection(
            UUID clusterId) {

        var cluster = clusterRepository.findById(clusterId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas cluster",

                                clusterId));

        UUID accountId = cluster.getAccountId();

        return syncCoordinator.execute(

                accountId,

                () -> {

                    AtlasClusterConnectionEntity connection = connectionRepository
                            .findByClusterIdAndDefaultConnectionTrue(
                                    clusterId)
                            .orElseThrow(

                                    () -> new AtlasResourceNotFoundException(
                                            "Default connection is not configured"));

                    return executeTest(

                            accountId,

                            connection.getId());
                });
    }

    // ==================================================
    // EXECUTE CONNECTION TEST
    // ==================================================

    private AtlasConnectionTestResponse executeTest(

            UUID accountId,

            UUID connectionId) {

        requireEnabledAccount(accountId);

        AtlasClusterConnectionEntity connection = connectionRepository.findByIdAndAccountId(

                connectionId,

                accountId

        ).orElseThrow(

                () -> new AtlasResourceNotFoundException(

                        "Atlas connection",

                        connectionId));

        UUID clusterId = connection.getClusterId();

        String connectionName = connection.getConnectionName();

        // Persist TESTING status.

        persistenceService.startConnectionTest(

                accountId,

                connectionId);

        long startedAt = System.nanoTime();

        boolean success = false;

        Long latencyMs = null;

        String serverVersion = null;

        AtlasConnectionStatus status = AtlasConnectionStatus.FAILED;

        String message = "MongoDB connection test failed.";

        try {

            // Resolve saved encrypted credentials.

            AtlasMongoConnectionConfiguration configuration = connectionResolver.resolveConnection(
                    connectionId);

            // Resolve target database.

            String databaseName = resolveDatabaseName(configuration);

            // Automatically close the client after testing.

            try (MongoClient client = mongoClientFactory.createClient(configuration)) {

                long pingStartedAt = System.nanoTime();

                // Execute MongoDB ping command.

                Document pingResponse = client

                        .getDatabase(databaseName)

                        .runCommand(
                                new Document("ping", 1));

                latencyMs = elapsedMilliseconds(
                        pingStartedAt);

                Object ok = pingResponse.get("ok");

                if (ok instanceof Number number

                        && number.doubleValue() == 1.0) {

                    success = true;

                    status = AtlasConnectionStatus.CONNECTED;

                    message = "MongoDB connection successful";

                    // Optional server information.

                    serverVersion = getServerVersion(client);

                } else {

                    message = "MongoDB returned an unsuccessful ping response.";
                }
            }

        } catch (RuntimeException exception) {

            AtlasMongoExceptionMapper.Failure failure = exceptionMapper.map(exception);

            success = false;

            status = failure.status();

            message = failure.message();

            latencyMs = null;

            serverVersion = null;

            // Never log credentials or raw exception messages.

            log.warn(

                    "MongoDB connection test failed: connectionId={}, status={}, exceptionType={}",

                    connectionId,

                    status,

                    exception.getClass().getSimpleName());
        }

        Instant testedAt = Instant.now();

        long durationMs = elapsedMilliseconds(startedAt);

        // Persist the final result.

        persistenceService.completeConnectionTest(

                accountId,

                connectionId,

                status,

                message,

                testedAt);

        log.info(

                "MongoDB connection test completed: connectionId={}, status={}, durationMs={}",

                connectionId,

                status,

                durationMs);

        return new AtlasConnectionTestResponse(

                connectionId,

                clusterId,

                connectionName,

                success,

                status,

                message,

                latencyMs,

                durationMs,

                serverVersion,

                testedAt);
    }

    // ==================================================
    // GET MONGODB SERVER VERSION
    // ==================================================

    private String getServerVersion(MongoClient client) {

        try {

            Document response = client

                    .getDatabase(DEFAULT_DATABASE)

                    .runCommand(
                            new Document("buildInfo", 1));

            return response.getString("version");

        } catch (RuntimeException exception) {

            // Version retrieval is optional.
            // A failed buildInfo command must not fail a successful ping.

            return null;
        }
    }

    // ==================================================
    // RESOLVE TARGET DATABASE
    // ==================================================

    private String resolveDatabaseName(
            AtlasMongoConnectionConfiguration configuration) {

        if (configuration.databaseName() != null

                && !configuration.databaseName().isBlank()) {

            return configuration.databaseName();
        }

        return DEFAULT_DATABASE;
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

    // ==================================================
    // REQUIRE ENABLED ACCOUNT
    // ==================================================

    private void requireEnabledAccount(UUID accountId) {

        var account = accountRepository.findById(accountId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas account",

                                accountId));

        if (!account.isEnabled()) {

            throw new AtlasConflictException(
                    "Parent Atlas account is disabled");
        }
    }

    // ==================================================
    // MEASURE ELAPSED TIME
    // ==================================================

    private long elapsedMilliseconds(long startedAt) {

        return TimeUnit.NANOSECONDS.toMillis(

                System.nanoTime() - startedAt);
    }
}