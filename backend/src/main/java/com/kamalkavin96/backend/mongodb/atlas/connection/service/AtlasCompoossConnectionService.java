package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;
import com.kamalkavin96.backend.mongodb.atlas.connection.security.AtlasMongoDestinationValidator;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;
import com.mongodb.ConnectionString;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

@lombok.extern.slf4j.Slf4j
@Service
public class AtlasCompoossConnectionService {
    private final AtlasClusterConnectionRepository connections;
    private final AtlasAccountRepository accounts;
    private final AtlasMongoConnectionResolver resolver;
    private final AtlasMongoDestinationValidator destinationValidator;
    private final String hostedUrl;
    private final boolean exportEnabled;
    private final String exportKey;

    public AtlasCompoossConnectionService(
            AtlasClusterConnectionRepository connections,
            AtlasAccountRepository accounts,
            AtlasMongoConnectionResolver resolver,
            AtlasMongoDestinationValidator destinationValidator,
            @Value("${mongodb.atlas.compooss.url:https://compooss.onrender.com/}") String hostedUrl,
            @Value("${mongodb.atlas.compooss.export-enabled:false}") boolean exportEnabled,
            @Value("${mongodb.atlas.compooss.export-key:}") String exportKey) {
        this.connections = connections;
        this.accounts = accounts;
        this.resolver = resolver;
        this.destinationValidator = destinationValidator;
        this.hostedUrl = validateUrl(hostedUrl);
        this.exportEnabled = exportEnabled;
        this.exportKey = exportKey;
    }

    public String hostedUrl() {
        return hostedUrl;
    }

    public boolean exportAvailable() {
        return exportEnabled && exportKey != null && exportKey.length() >= 32;
    }

    public String exportUri(UUID clusterId, UUID connectionId, String suppliedKey) {
        // Do not expose credentials via the ordinary list/details endpoints.
        // A configured high-entropy export key is separate from database credentials.
        if (!exportAvailable() || suppliedKey == null || suppliedKey.length() > 1024
                || !MessageDigest.isEqual(exportKey.getBytes(StandardCharsets.UTF_8),
                        suppliedKey.getBytes(StandardCharsets.UTF_8))) {
            log.warn("Atlas URI export denied: clusterId={}, connectionId={}", clusterId, connectionId);
            throw new AtlasException("ATLAS_URI_EXPORT_FORBIDDEN",
                    "Connection URI export is disabled or the export key is incorrect",
                    HttpStatus.FORBIDDEN);
        }

        var entity = connections.findByIdAndClusterId(connectionId, clusterId)
                .orElseThrow(() -> new AtlasException("ATLAS_URI_EXPORT_NOT_FOUND",
                        "Connection not found in the selected cluster", HttpStatus.NOT_FOUND));

        if (accounts.findById(entity.getAccountId()).filter(account -> account.isEnabled()).isEmpty()) {
            throw new AtlasException("ATLAS_URI_EXPORT_FORBIDDEN",
                    "The associated Atlas account is disabled or unavailable", HttpStatus.FORBIDDEN);
        }

        var configuration = resolver.resolve(entity);
        destinationValidator.validate(configuration);

        try {
            ConnectionString parsed = configuration.connectionType() == AtlasConnectionType.HOST_PORT
                    ? null : new ConnectionString(configuration.connectionString());
            String source = null;
            if (configuration.authType() == AtlasDatabaseAuthType.URI_EMBEDDED && parsed != null) {
                var credential = parsed.getCredential();
                source = credential == null ? null : credential.getSource();
            }
            String uri = AtlasConnectionUriBuilder.build(configuration,
                    parsed == null ? null : parsed.getDatabase(), source);
            // Verify the resulting syntax using the same MongoDB driver.
            new ConnectionString(uri);
            log.info("Atlas URI exported: clusterId={}, connectionId={}", clusterId, connectionId);
            return uri;
        } catch (RuntimeException ex) {
            // Never expose exception text/causes containing the connection string.
            throw new AtlasValidationException("Unable to construct a valid MongoDB connection URI");
        }
    }

    private static String validateUrl(String value) {
        try {
            URI uri = URI.create(value);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                    || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null) {
                throw new IllegalArgumentException();
            }
            return uri.toASCIIString();
        } catch (RuntimeException exception) {
            throw new IllegalArgumentException("Configure a valid HTTPS MongoDB Compooss URL");
        }
    }
}
