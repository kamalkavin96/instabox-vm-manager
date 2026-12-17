package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.mongodb.ConnectionString;

import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class AtlasConnectionValidator {

    private static final int DEFAULT_PORT = 27017;

    public void validate(
            AtlasClusterConnectionEntity entity,
            String connectionString,
            String password) {

        requireText(
                entity.getConnectionName(),
                "Connection name is required");

        if (entity.getConnectionType() == null) {

            throw new AtlasValidationException(
                    "Connection type is required");
        }

        if (entity.getAuthType() == null) {

            throw new AtlasValidationException(
                    "Authentication type is required");
        }

        ConnectionString parsedUri = null;

        switch (entity.getConnectionType()) {

            case ATLAS_SRV -> {

                requireText(
                        connectionString,
                        "Atlas SRV connection string is required");

                if (!connectionString.startsWith("mongodb+srv://")) {

                    throw new AtlasValidationException(
                            "Atlas SRV requires mongodb+srv://");
                }

                parsedUri = parseConnectionString(connectionString);

                String host = parsedUri.getHosts().getFirst()
                        .toLowerCase(Locale.ROOT);

                if (!host.endsWith(".mongodb.net")) {

                    throw new AtlasValidationException(
                            "Atlas SRV requires a MongoDB Atlas hostname");
                }

                if (!entity.isTlsEnabled()) {

                    throw new AtlasValidationException(
                            "TLS must be enabled for Atlas SRV");
                }
            }

            case CUSTOM_URI -> {

                requireText(
                        connectionString,
                        "MongoDB connection string is required");

                parsedUri = parseConnectionString(connectionString);
            }

            case HOST_PORT -> {

                requireText(
                        entity.getHost(),
                        "MongoDB host is required");

                if (hasText(connectionString)) {

                    throw new AtlasValidationException(
                            "HOST_PORT cannot contain a connection string");
                }

                validateHost(entity.getHost());

                if (entity.getPort() == null) {

                    entity.setPort(DEFAULT_PORT);
                }

                if (entity.getPort() < 1
                        || entity.getPort() > 65535) {

                    throw new AtlasValidationException(
                            "Port must be between 1 and 65535");
                }
            }
        }

        // URI-based connections must not contain separate hosts.

        if (entity.getConnectionType() != AtlasConnectionType.HOST_PORT) {

            if (hasText(entity.getHost())
                    || entity.getPort() != null) {

                throw new AtlasValidationException(
                        "URI-based connections cannot contain a separate host or port");
            }
        }

        validateAuthentication(
                entity,
                parsedUri,
                password);

        validateTls(
                entity,
                parsedUri);

        validateDatabaseOptions(
                entity,
                parsedUri);
    }

    // ==================================================
    // AUTHENTICATION VALIDATION
    // ==================================================

    private void validateAuthentication(
            AtlasClusterConnectionEntity entity,
            ConnectionString parsedUri,
            String password) {

        boolean embeddedCredentials = parsedUri != null
                && parsedUri.getCredential() != null;

        switch (entity.getAuthType()) {

            case NONE -> {

                if (embeddedCredentials
                        || hasText(entity.getUsername())
                        || hasText(password)) {

                    throw new AtlasValidationException(
                            "Credentials are not allowed with NONE authentication");
                }
            }

            case USERNAME_PASSWORD -> {

                requireText(
                        entity.getUsername(),
                        "Username is required");

                requireText(
                        password,
                        "Password is required");

                if (embeddedCredentials) {

                    throw new AtlasValidationException(
                            "Remove embedded credentials when using separate username and password");
                }
            }

            case URI_EMBEDDED -> {

                if (!embeddedCredentials
                        || parsedUri.getCredential().getUserName() == null
                        || parsedUri.getCredential().getPassword() == null
                        || parsedUri.getCredential().getPassword().length == 0) {

                    throw new AtlasValidationException(
                            "Connection URI must contain username and password");
                }

                if (hasText(entity.getUsername())
                        || hasText(password)) {

                    throw new AtlasValidationException(
                            "Separate credentials are not allowed with URI_EMBEDDED");
                }

                var mechanism = parsedUri.getCredential().getAuthenticationMechanism();

                if (mechanism != null
                        && !mechanism.name().equals("SCRAM_SHA_1")
                        && !mechanism.name().equals("SCRAM_SHA_256")) {

                    throw new AtlasValidationException(
                            "Only SCRAM authentication is currently supported");
                }
            }

            case X509, AWS_IAM, OIDC ->

                throw new AtlasValidationException(
                        "Selected authentication type is not supported yet");
        }
    }

    // ==================================================
    // TLS VALIDATION
    // ==================================================

    private void validateTls(
            AtlasClusterConnectionEntity entity,
            ConnectionString parsedUri) {

        if (parsedUri == null) {
            return;
        }

        Boolean uriTls = parsedUri.getSslEnabled();

        if (uriTls != null
                && uriTls != entity.isTlsEnabled()) {

            throw new AtlasValidationException(
                    "URI TLS configuration conflicts with profile TLS configuration");
        }

        if (Boolean.TRUE.equals(
                parsedUri.getSslInvalidHostnameAllowed())) {

            throw new AtlasValidationException(
                    "Invalid TLS hostnames are not allowed");
        }
    }

    // ==================================================
    // DATABASE OPTION VALIDATION
    // ==================================================

    private void validateDatabaseOptions(
            AtlasClusterConnectionEntity entity,
            ConnectionString parsedUri) {

        if (parsedUri == null) {
            return;
        }

        if (hasText(entity.getDatabaseName())
                && hasText(parsedUri.getDatabase())
                && !entity.getDatabaseName().equals(
                        parsedUri.getDatabase())) {

            throw new AtlasValidationException(
                    "Database name conflicts with the connection URI");
        }

        if (hasText(entity.getReplicaSet())
                && hasText(parsedUri.getRequiredReplicaSetName())
                && !entity.getReplicaSet().equals(
                        parsedUri.getRequiredReplicaSetName())) {

            throw new AtlasValidationException(
                    "Replica set conflicts with the connection URI");
        }

        if (parsedUri.getCredential() != null
                && hasText(entity.getAuthDatabase())
                && !entity.getAuthDatabase().equals(
                        parsedUri.getCredential().getSource())) {

            throw new AtlasValidationException(
                    "Authentication database conflicts with the connection URI");
        }
    }

    // ==================================================
    // URI PARSING
    // ==================================================

    private ConnectionString parseConnectionString(String value) {

        if (!value.startsWith("mongodb://")
                && !value.startsWith("mongodb+srv://")) {

            throw new AtlasValidationException(
                    "Invalid MongoDB connection string scheme");
        }

        try {

            return new ConnectionString(value);

        } catch (RuntimeException exception) {

            // Never expose parser errors containing credentials.

            throw new AtlasValidationException(
                    "Invalid MongoDB connection string");
        }
    }

    private void validateHost(String host) {

        if (host.length() > 255
                || !host.matches("[a-zA-Z0-9._-]+")) {

            throw new AtlasValidationException(
                    "Invalid MongoDB hostname or IPv4 address");
        }
    }

    private void requireText(String value, String message) {

        if (!hasText(value)) {

            throw new AtlasValidationException(message);
        }
    }

    private boolean hasText(String value) {

        return value != null && !value.isBlank();
    }
}