package com.kamalkavin96.backend.mongodb.atlas.account.service;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasCreateAccountRequest;
import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasCreateAccountResponse;
import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasAccountResponse;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.mapper.AtlasAccountMapper;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasAccountApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasAccountSyncResult;

import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasAccountCreationService {

    private final AtlasAccountPersistenceService persistenceService;

    private final AtlasAccountApiClient accountApiClient;

    private final AtlasAccountSyncService accountSyncService;

    private final AtlasAccountMapper accountMapper;

    private final Validator validator;

    // ==================================================
    // CREATE ACCOUNT AND IMPORT COMPLETE HIERARCHY
    // ==================================================

    public AtlasCreateAccountResponse createAccount(
            AtlasCreateAccountRequest request) {

        // STEP 1: Validate request.

        validateRequest(request);

        // STEP 2: Prepare credentials.

        AtlasCredentials credentials = createCredentials(request);

        // STEP 3: Check duplicate credentials.

        persistenceService.ensureCredentialsAvailable(
                credentials);

        // STEP 4: Validate credentials with MongoDB Atlas.
        // Retrieve organizations in the same operation.

        List<AtlasOrganizationResponse> organizations = accountApiClient.validateAndFetchOrganizations(
                credentials);

        // STEP 5: Encrypt credentials and save account.

        AtlasAccountEntity savedAccount = persistenceService.createValidatedAccount(

                request,

                credentials);

        log.info(

                "Atlas account created: accountId={}, authType={}",

                savedAccount.getId(),

                savedAccount.getAuthType());

        // STEP 6: Automatically import complete hierarchy.
        // Reuse organizations retrieved during validation.

        AtlasAccountSyncResult syncResult = accountSyncService.syncValidatedAccount(

                savedAccount.getId(),

                organizations);

        // STEP 7: Reload account with latest persisted status.

        AtlasAccountEntity synchronizedAccount = persistenceService.getAccount(
                savedAccount.getId());

        // STEP 8: Convert account to safe response.

        AtlasAccountResponse accountResponse = accountMapper.toResponse(
                synchronizedAccount);

        // STEP 9: Return account and synchronization result.

        return new AtlasCreateAccountResponse(

                true,

                resolveMessage(syncResult),

                accountResponse,

                syncResult);
    }

    // ==================================================
    // VALIDATE ACCOUNT CREATION REQUEST
    // ==================================================

    private void validateRequest(
            AtlasCreateAccountRequest request) {

        if (request == null) {

            throw new AtlasValidationException(
                    "Account creation request is required");
        }

        if (!validator.validate(request).isEmpty()) {

            throw new AtlasValidationException(
                    "Account creation request contains invalid fields");
        }

        switch (request.authType()) {

            case API_KEY -> validateApiKeyRequest(request);

            case SERVICE_ACCOUNT ->
                validateServiceAccountRequest(request);
        }
    }

    // ==================================================
    // VALIDATE API KEY AUTHENTICATION
    // ==================================================

    private void validateApiKeyRequest(
            AtlasCreateAccountRequest request) {

        requireValue(

                request.publicKey(),

                "Public key is required");

        requireValue(

                request.privateKey(),

                "Private key is required");

        if (request.clientId() != null

                || request.clientSecret() != null) {

            throw new AtlasValidationException(
                    "Client ID and client secret are not allowed for API key authentication");
        }
    }

    // ==================================================
    // VALIDATE SERVICE ACCOUNT AUTHENTICATION
    // ==================================================

    private void validateServiceAccountRequest(
            AtlasCreateAccountRequest request) {

        requireValue(

                request.clientId(),

                "Client ID is required");

        requireValue(

                request.clientSecret(),

                "Client secret is required");

        if (request.publicKey() != null

                || request.privateKey() != null) {

            throw new AtlasValidationException(
                    "Public key and private key are not allowed for service account authentication");
        }
    }

    // ==================================================
    // CREATE AUTHENTICATION CREDENTIALS
    // ==================================================

    private AtlasCredentials createCredentials(
            AtlasCreateAccountRequest request) {

        return switch (request.authType()) {

            case API_KEY -> AtlasCredentials.apiKey(

                    null,

                    request.publicKey().trim(),

                    request.privateKey());

            case SERVICE_ACCOUNT ->
                AtlasCredentials.serviceAccount(

                        null,

                        request.clientId().trim(),

                        request.clientSecret());
        };
    }

    // ==================================================
    // VALIDATE REQUIRED VALUE
    // ==================================================

    private void requireValue(

            String value,

            String message) {

        if (value == null || value.isBlank()) {

            throw new AtlasValidationException(message);
        }
    }

    // ==================================================
    // RESOLVE ACCOUNT CREATION MESSAGE
    // ==================================================

    private String resolveMessage(
            AtlasAccountSyncResult result) {

        return switch (result.syncStatus()) {

            case SUCCESS ->

                "Atlas account created and synchronized successfully";

            case PARTIAL_SUCCESS ->

                "Atlas account created with partial synchronization";

            case FAILED ->

                "Atlas account created, but resource synchronization failed";

            default ->

                "Atlas account created successfully";
        };
    }
}