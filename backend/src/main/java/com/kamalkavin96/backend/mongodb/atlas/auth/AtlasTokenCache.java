package com.kamalkavin96.backend.mongodb.atlas.auth;

import com.kamalkavin96.backend.mongodb.atlas.auth.dto.AtlasOAuthTokenResponse;
import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

import java.time.Duration;
import java.time.Instant;

import java.util.Base64;
import java.util.UUID;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Component
public class AtlasTokenCache {

    private final AtlasOAuthAuthProvider oauthAuthProvider;

    private final Duration expiryBuffer;

    private final ConcurrentMap<UUID, CachedToken> tokens = new ConcurrentHashMap<>();

    public AtlasTokenCache(

            AtlasOAuthAuthProvider oauthAuthProvider,

            AtlasProperties properties) {

        this.oauthAuthProvider = oauthAuthProvider;

        this.expiryBuffer = properties.getAuth().getTokenExpiryBuffer();

        if (expiryBuffer == null
                || expiryBuffer.isNegative()) {

            throw new IllegalStateException(
                    "Atlas token expiry buffer must not be negative");
        }
    }

    // Get Valid Access Token

    public String getAccessToken(
            AtlasCredentials credentials) {

        validateCredentials(credentials);

        UUID accountId = credentials.getAccountId();

        // Unsaved accounts must always validate
        // their supplied credentials directly.

        if (accountId == null) {

            return oauthAuthProvider
                    .generateToken(credentials)
                    .accessToken();
        }

        String fingerprint = createCredentialFingerprint(credentials);

        CachedToken cachedToken = tokens.get(accountId);

        if (isUsable(cachedToken, fingerprint)) {

            return cachedToken.accessToken();
        }

        CachedToken updatedToken = tokens.compute(

                accountId,

                (id, existingToken) -> {

                    if (isUsable(
                            existingToken,
                            fingerprint)) {

                        return existingToken;
                    }

                    return generateCachedToken(
                            credentials,
                            fingerprint);
                });

        return updatedToken.accessToken();
    }

    // Generate New Cached Token

    private CachedToken generateCachedToken(

            AtlasCredentials credentials,

            String fingerprint) {

        Instant requestedAt = Instant.now();

        AtlasOAuthTokenResponse response = oauthAuthProvider.generateToken(credentials);

        Instant expiresAt = requestedAt.plusSeconds(
                response.expiresIn());

        Duration tokenLifetime = Duration.ofSeconds(response.expiresIn());

        Duration maximumBuffer = tokenLifetime.dividedBy(2);

        Duration effectiveBuffer = expiryBuffer.compareTo(maximumBuffer) > 0

                ? maximumBuffer

                : expiryBuffer;

        Instant refreshAt = expiresAt.minus(effectiveBuffer);

        return new CachedToken(

                response.accessToken(),

                fingerprint,

                expiresAt,

                refreshAt);
    }

    // Check Cached Token Validity

    private boolean isUsable(

            CachedToken token,

            String fingerprint) {

        if (token == null) {

            return false;
        }

        return token.credentialFingerprint()
                .equals(fingerprint)

                && Instant.now().isBefore(
                        token.refreshAt());
    }

    // Invalidate Account Token

    public void invalidate(UUID accountId) {

        if (accountId != null) {

            tokens.remove(accountId);
        }
    }

    // Invalidate Only The Rejected Token

    public void invalidateIfMatches(

            UUID accountId,

            String rejectedToken) {

        if (accountId == null
                || rejectedToken == null) {

            return;
        }

        tokens.computeIfPresent(

                accountId,

                (id, cachedToken) ->

                cachedToken.accessToken()
                        .equals(rejectedToken)

                                ? null

                                : cachedToken);
    }

    // Remove Expired Tokens

    public void removeExpiredTokens() {

        Instant now = Instant.now();

        tokens.entrySet().removeIf(

                entry -> !now.isBefore(
                        entry.getValue().expiresAt()));
    }

    // Clear All Cached Tokens

    public void clear() {

        tokens.clear();
    }

    // Cache Statistics

    public int size() {

        return tokens.size();
    }

    // Credential Fingerprint

    private String createCredentialFingerprint(
            AtlasCredentials credentials) {

        try {

            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            digest.update(

                    credentials.getClientId()
                            .getBytes(
                                    StandardCharsets.UTF_8));

            digest.update((byte) 0);

            digest.update(

                    credentials.getClientSecret()
                            .getBytes(
                                    StandardCharsets.UTF_8));

            return Base64.getEncoder()
                    .encodeToString(
                            digest.digest());

        } catch (NoSuchAlgorithmException exception) {

            throw new IllegalStateException(
                    "SHA-256 algorithm is unavailable");
        }
    }

    // Validate Credentials

    private void validateCredentials(
            AtlasCredentials credentials) {

        if (credentials == null
                || !credentials.isServiceAccount()) {

            throw new AtlasValidationException(
                    "Service account credentials are required");
        }
    }

    // Internal Cached Token

    private record CachedToken(

            String accessToken,

            String credentialFingerprint,

            Instant expiresAt,

            Instant refreshAt

    ) {

        @Override
        public String toString() {

            return "CachedToken{"
                    + "accessToken=REDACTED"
                    + ", expiresAt=" + expiresAt
                    + ", refreshAt=" + refreshAt
                    + '}';
        }
    }
}