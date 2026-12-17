package com.kamalkavin96.backend.mongodb.atlas.connection.client;

import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasMongoConnectionConfiguration;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;

import com.kamalkavin96.backend.mongodb.atlas.connection.exception.AtlasMongoConnectionException;

import com.kamalkavin96.backend.mongodb.atlas.connection.security.AtlasMongoDestinationValidator;

import com.kamalkavin96.backend.mongodb.atlas.connection.service.AtlasMongoConnectionResolver;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.MongoCredential;
import com.mongodb.ServerAddress;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.time.Duration;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import java.util.concurrent.TimeUnit;

@Component
@RequiredArgsConstructor
public class AtlasMongoClientFactory {

    private static final int DEFAULT_PORT = 27017;

    private static final String DEFAULT_AUTH_DATABASE = "admin";

    private static final String DEFAULT_APPLICATION_NAME = "CloudManager-MongoDB-Atlas";

    private final AtlasProperties properties;

    private final AtlasMongoConnectionResolver connectionResolver;

    private final AtlasMongoDestinationValidator destinationValidator;

    // ==================================================
    // CREATE CLIENT BY CONNECTION ID
    // ==================================================

    public MongoClient createClient(UUID connectionId) {

        AtlasMongoConnectionConfiguration configuration = connectionResolver.resolveConnection(
                connectionId);

        return createClient(configuration);
    }

    // ==================================================
    // CREATE DEFAULT CLUSTER CLIENT
    // ==================================================

    public MongoClient createDefaultClient(UUID clusterId) {

        AtlasMongoConnectionConfiguration configuration = connectionResolver.resolveDefaultConnection(
                clusterId);

        return createClient(configuration);
    }

    // ==================================================
    // CREATE CLIENT FROM CONFIGURATION
    // ==================================================

    public MongoClient createClient(
            AtlasMongoConnectionConfiguration configuration) {

        MongoClientSettings settings = buildSettings(configuration);

        try {

            return MongoClients.create(settings);

        } catch (RuntimeException exception) {

            throw new AtlasMongoConnectionException(
                    "Unable to initialize MongoDB client");
        }
    }

    // ==================================================
    // BUILD CLIENT SETTINGS
    // ==================================================

    public MongoClientSettings buildSettings(
            AtlasMongoConnectionConfiguration configuration) {

        destinationValidator.validate(configuration);

        try {

            MongoClientSettings.Builder builder = MongoClientSettings.builder();

            // Apply URI or host and port.

            ConnectionString connectionString = applyConnectionConfiguration(

                    builder,

                    configuration);

            // Apply authentication.

            applyAuthentication(

                    builder,

                    configuration,

                    connectionString);

            // Apply security and infrastructure settings.

            applyTls(builder, configuration);

            applyTimeouts(builder);

            applyConnectionPool(builder);

            applyReplicaSet(builder, configuration);

            // Set application name.

            builder.applicationName(
                    DEFAULT_APPLICATION_NAME);

            return builder.build();

        } catch (AtlasException exception) {

            throw exception;

        } catch (RuntimeException exception) {

            throw new AtlasMongoConnectionException(
                    "Unable to configure MongoDB client");
        }
    }

    // ==================================================
    // APPLY CONNECTION CONFIGURATION
    // ==================================================

    private ConnectionString applyConnectionConfiguration(

            MongoClientSettings.Builder builder,

            AtlasMongoConnectionConfiguration configuration) {

        if (configuration.connectionType() == AtlasConnectionType.HOST_PORT) {

            int port = configuration.port() == null

                    ? DEFAULT_PORT

                    : configuration.port();

            builder.applyToClusterSettings(

                    settings -> settings.hosts(

                            List.of(

                                    new ServerAddress(

                                            configuration.host(),

                                            port))));

            return null;
        }

        // Atlas SRV or custom URI.

        ConnectionString connectionString = new ConnectionString(
                configuration.connectionString());

        builder.applyConnectionString(
                connectionString);

        return connectionString;
    }

    // ==================================================
    // APPLY AUTHENTICATION
    // ==================================================

    private void applyAuthentication(

            MongoClientSettings.Builder builder,

            AtlasMongoConnectionConfiguration configuration,

            ConnectionString connectionString) {

        switch (configuration.authType()) {

            case NONE -> {

                if (connectionString != null

                        && connectionString.getCredential() != null) {

                    throw new AtlasValidationException(
                            "Unexpected credentials in connection URI");
                }
            }

            case URI_EMBEDDED -> {

                if (connectionString == null

                        || connectionString.getCredential() == null) {

                    throw new AtlasValidationException(
                            "Embedded MongoDB credentials are required");
                }

                builder.credential(
                        connectionString.getCredential());
            }

            case USERNAME_PASSWORD -> {

                if (configuration.username() == null

                        || configuration.password() == null) {

                    throw new AtlasValidationException(
                            "MongoDB username and password are required");
                }

                String authDatabase = resolveAuthDatabase(

                        configuration,

                        connectionString);

                char[] password = configuration.password().toCharArray();

                try {

                    MongoCredential credential = MongoCredential.createCredential(

                            configuration.username(),

                            authDatabase,

                            password);

                    builder.credential(credential);

                } finally {

                    Arrays.fill(password, '\0');
                }
            }

            case X509, AWS_IAM, OIDC ->

                throw new AtlasValidationException(
                        "Authentication type is not supported yet");
        }
    }

    // ==================================================
    // RESOLVE AUTHENTICATION DATABASE
    // ==================================================

    private String resolveAuthDatabase(

            AtlasMongoConnectionConfiguration configuration,

            ConnectionString connectionString) {

        if (configuration.authDatabase() != null

                && !configuration.authDatabase().isBlank()) {

            return configuration.authDatabase();
        }

        if (connectionString != null

                && connectionString.getDatabase() != null

                && !connectionString.getDatabase().isBlank()) {

            return connectionString.getDatabase();
        }

        return DEFAULT_AUTH_DATABASE;
    }

    // ==================================================
    // APPLY TLS
    // ==================================================

    private void applyTls(

            MongoClientSettings.Builder builder,

            AtlasMongoConnectionConfiguration configuration) {

        builder.applyToSslSettings(

                settings -> settings

                        .enabled(
                                configuration.tlsEnabled())

                        .invalidHostNameAllowed(false));
    }

    // ==================================================
    // APPLY TIMEOUTS
    // ==================================================

    private void applyTimeouts(
            MongoClientSettings.Builder builder) {

        AtlasProperties.Connection connection = properties.getConnection();

        builder.applyToSocketSettings(

                settings -> settings

                        .connectTimeout(

                                toMilliseconds(
                                        connection.getConnectTimeout()),

                                TimeUnit.MILLISECONDS)

                        .readTimeout(

                                toMilliseconds(
                                        connection.getSocketTimeout()),

                                TimeUnit.MILLISECONDS));

        builder.applyToClusterSettings(

                settings -> settings.serverSelectionTimeout(

                        toMilliseconds(
                                connection.getServerSelectionTimeout()),

                        TimeUnit.MILLISECONDS));
    }

    // ==================================================
    // APPLY CONNECTION POOL
    // ==================================================

    private void applyConnectionPool(
            MongoClientSettings.Builder builder) {

        AtlasProperties.Connection connection = properties.getConnection();

        builder.applyToConnectionPoolSettings(

                settings -> settings

                        .maxSize(
                                connection.getMaxPoolSize())

                        .minSize(
                                connection.getMinPoolSize())

                        .maxConnectionIdleTime(

                                toMilliseconds(
                                        connection.getMaxIdleTime()),

                                TimeUnit.MILLISECONDS)

                        .maxWaitTime(

                                toMilliseconds(
                                        connection.getServerSelectionTimeout()),

                                TimeUnit.MILLISECONDS));
    }

    // ==================================================
    // APPLY REPLICA SET
    // ==================================================

    private void applyReplicaSet(

            MongoClientSettings.Builder builder,

            AtlasMongoConnectionConfiguration configuration) {

        if (configuration.replicaSet() == null

                || configuration.replicaSet().isBlank()) {

            return;
        }

        builder.applyToClusterSettings(

                settings -> settings.requiredReplicaSetName(

                        configuration.replicaSet()));
    }

    // ==================================================
    // DURATION CONVERSION
    // ==================================================

    private int toMilliseconds(Duration duration) {

        if (duration == null

                || duration.isNegative()

                || duration.isZero()) {

            throw new AtlasValidationException(
                    "MongoDB timeout configuration is invalid");
        }

        long milliseconds = duration.toMillis();

        if (milliseconds < 1
                || milliseconds > Integer.MAX_VALUE) {

            throw new AtlasValidationException(
                    "MongoDB timeout is outside the supported range");
        }

        return (int) milliseconds;
    }
}