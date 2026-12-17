package com.kamalkavin96.backend.mongodb.atlas.auth;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;
import com.kamalkavin96.backend.mongodb.atlas.security.AtlasEncryptionService;

import lombok.Getter;

import java.util.UUID;

@Getter
public final class AtlasCredentials {

    private final UUID accountId;

    private final AtlasAuthType authType;

    // API Key Authentication

    private final String publicKey;

    private final String privateKey;

    // Service Account Authentication

    private final String clientId;

    private final String clientSecret;

    private AtlasCredentials(
            UUID accountId,
            AtlasAuthType authType,
            String publicKey,
            String privateKey,
            String clientId,
            String clientSecret) {

        this.accountId = accountId;
        this.authType = authType;
        this.publicKey = publicKey;
        this.privateKey = privateKey;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    // Create API Key Credentials

    public static AtlasCredentials apiKey(
            UUID accountId,
            String publicKey,
            String privateKey) {

        requireValue(publicKey, "Atlas public key");

        requireValue(privateKey, "Atlas private key");

        return new AtlasCredentials(
                accountId,
                AtlasAuthType.API_KEY,
                publicKey,
                privateKey,
                null,
                null);
    }

    // Create Service Account Credentials

    public static AtlasCredentials serviceAccount(
            UUID accountId,
            String clientId,
            String clientSecret) {

        requireValue(clientId, "Atlas client ID");

        requireValue(clientSecret, "Atlas client secret");

        return new AtlasCredentials(
                accountId,
                AtlasAuthType.SERVICE_ACCOUNT,
                null,
                null,
                clientId,
                clientSecret);
    }

    // Create Credentials From Stored Account

    public static AtlasCredentials fromAccount(
            AtlasAccountEntity account,
            AtlasEncryptionService encryptionService) {

        if (account == null) {

            throw new AtlasValidationException(
                    "Atlas account is required");
        }

        if (account.getAuthType() == null) {

            throw new AtlasValidationException(
                    "Atlas authentication type is required");
        }

        return switch (account.getAuthType()) {

            case API_KEY -> apiKey(

                    account.getId(),

                    account.getPublicKey(),

                    encryptionService.decrypt(
                            account.getPrivateKey()));

            case SERVICE_ACCOUNT -> serviceAccount(

                    account.getId(),

                    account.getClientId(),

                    encryptionService.decrypt(
                            account.getClientSecret()));
        };
    }

    // Authentication Type Helpers

    public boolean isApiKey() {

        return authType == AtlasAuthType.API_KEY;
    }

    public boolean isServiceAccount() {

        return authType == AtlasAuthType.SERVICE_ACCOUNT;
    }

    // Credential Validation

    private static void requireValue(
            String value,
            String fieldName) {

        if (value == null || value.isBlank()) {

            throw new AtlasValidationException(
                    fieldName + " is required");
        }
    }

    // Safe String Representation

    @Override
    public String toString() {

        return "AtlasCredentials{"
                + "accountId=" + accountId
                + ", authType=" + authType
                + ", credentials=REDACTED"
                + '}';
    }
}