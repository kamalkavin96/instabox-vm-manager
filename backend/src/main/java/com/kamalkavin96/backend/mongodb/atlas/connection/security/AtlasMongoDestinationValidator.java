package com.kamalkavin96.backend.mongodb.atlas.connection.security;

import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasMongoConnectionConfiguration;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.mongodb.ConnectionString;
import com.mongodb.ServerAddress;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class AtlasMongoDestinationValidator {

    private static final int DEFAULT_PORT = 27017;

    private static final Set<String> ALLOWED_URI_OPTIONS = Set.of(

            "authsource",
            "authmechanism",

            "tls",
            "ssl",

            "replicaset",

            "retrywrites",
            "retryreads",

            "w",
            "wtimeoutms",
            "journal",

            "readpreference",
            "readconcernlevel",

            "appname",

            "directconnection");

    private final AtlasProperties properties;

    // ==================================================
    // VALIDATE CONNECTION DESTINATION
    // ==================================================

    public void validate(
            AtlasMongoConnectionConfiguration configuration) {

        validateTls(configuration);

        if (configuration.connectionType() == AtlasConnectionType.HOST_PORT) {

            validateHost(configuration.host());

            validatePort(

                    configuration.port() == null

                            ? DEFAULT_PORT

                            : configuration.port());

            return;
        }

        validateConnectionString(
                configuration.connectionString());
    }

    // ==================================================
    // VALIDATE URI
    // ==================================================

    private void validateConnectionString(String uri) {

        if (uri == null || uri.isBlank()) {

            throw new AtlasValidationException(
                    "MongoDB connection string is required");
        }

        validateUriOptions(uri);

        ConnectionString connectionString;

        try {

            connectionString = new ConnectionString(uri);

        } catch (RuntimeException exception) {

            throw new AtlasValidationException(
                    "Invalid MongoDB connection string");
        }

        if (connectionString.getHosts().isEmpty()) {

            throw new AtlasValidationException(
                    "MongoDB connection must contain a hostname");
        }

        for (String host : connectionString.getHosts()) {

            ServerAddress address;

            try {

                address = new ServerAddress(host);

            } catch (RuntimeException exception) {

                throw new AtlasValidationException(
                        "Invalid MongoDB server address");
            }

            validateHost(address.getHost());

            validatePort(address.getPort());
        }

        if (Boolean.TRUE.equals(
                connectionString.getSslInvalidHostnameAllowed())) {

            throw new AtlasValidationException(
                    "Invalid TLS hostnames are not permitted");
        }
    }

    // ==================================================
    // VALIDATE HOST
    // ==================================================

    public void validateHost(String host) {

        if (host == null || host.isBlank()) {

            throw new AtlasValidationException(
                    "MongoDB hostname is required");
        }

        String normalizedHost = normalize(host);

        boolean allowed = properties

                .getConnection()

                .getAllowedHosts()

                .stream()

                .anyMatch(

                        pattern -> matchesHost(

                                normalizedHost,

                                normalize(pattern)));

        if (!allowed) {

            throw new AtlasValidationException(
                    "MongoDB destination is not permitted");
        }
    }

    // ==================================================
    // VALIDATE PORT
    // ==================================================

    public void validatePort(int port) {

        if (port < 1 || port > 65535) {

            throw new AtlasValidationException(
                    "Invalid MongoDB port");
        }

        if (!properties.getConnection()
                .getAllowedPorts()
                .contains(port)) {

            throw new AtlasValidationException(
                    "MongoDB destination port is not permitted");
        }
    }

    // ==================================================
    // VALIDATE TLS
    // ==================================================

    private void validateTls(
            AtlasMongoConnectionConfiguration configuration) {

        if (!configuration.tlsEnabled()

                && !properties.getConnection()
                        .isAllowInsecureTls()) {

            throw new AtlasValidationException(
                    "MongoDB connections without TLS are disabled");
        }
    }

    // ==================================================
    // VALIDATE URI OPTIONS
    // ==================================================

    private void validateUriOptions(String uri) {

        int queryIndex = uri.indexOf('?');

        if (queryIndex < 0) {
            return;
        }

        String query = uri.substring(queryIndex + 1);

        if (query.isBlank()) {
            return;
        }

        for (String option : query.split("[&;]")) {

            int separator = option.indexOf('=');

            if (separator <= 0) {

                throw new AtlasValidationException(
                        "Invalid MongoDB URI option");
            }

            String key = option.substring(0, separator)

                    .toLowerCase(Locale.ROOT);

            if (!ALLOWED_URI_OPTIONS.contains(key)) {

                throw new AtlasValidationException(
                        "Unsupported MongoDB URI option");
            }
        }
    }

    // ==================================================
    // HOST PATTERN MATCHING
    // ==================================================

    private boolean matchesHost(

            String host,

            String pattern) {

        if (pattern.startsWith("*.")) {

            String suffix = pattern.substring(1);

            return host.endsWith(suffix)

                    && host.length() > suffix.length();
        }

        return host.equals(pattern);
    }

    private String normalize(String value) {

        return value.trim()

                .toLowerCase(Locale.ROOT)

                .replaceFirst("\\.$", "");
    }
}