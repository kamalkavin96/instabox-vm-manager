package com.kamalkavin96.backend.mongodb.atlas.account.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasCreateAccountRequest;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.security.AtlasEncryptionService;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import org.springframework.dao.DataIntegrityViolationException;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasUpdateAccountRequest;

import java.util.Objects;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasAccountPersistenceService {

        private final AtlasAccountRepository accountRepository;
        private final AtlasEncryptionService encryptionService;

        // ==================================================
        // GET ACCOUNT
        // ==================================================

        @Transactional(readOnly = true)
        public AtlasAccountEntity getAccount(UUID accountId) {

                return requireAccount(accountId);
        }

        // ==================================================
        // GET ALL ENABLED ACCOUNTS
        // ==================================================

        @Transactional(readOnly = true)
        public List<AtlasAccountEntity> findEnabledAccounts() {

                return accountRepository.findAllByEnabledTrue();
        }

        // ==================================================
        // START ACCOUNT SYNCHRONIZATION
        // ==================================================

        @Transactional
        public AtlasAccountEntity startSync(UUID accountId) {

                AtlasAccountEntity account = requireAccount(accountId);

                if (!account.isEnabled()) {

                        throw new AtlasConflictException(
                                        "Atlas account is disabled");
                }

                account.setSyncStatus(
                                AtlasSyncStatus.SYNCING);

                account.setSyncError(null);

                return accountRepository.saveAndFlush(account);
        }

        // ==================================================
        // MARK CREDENTIALS VALIDATED
        // ==================================================

        @Transactional
        public void markValidated(UUID accountId) {

                AtlasAccountEntity account = requireAccount(accountId);

                account.setStatus(
                                AtlasAccountStatus.ACTIVE);

                account.setLastValidatedAt(
                                Instant.now());

                accountRepository.save(account);
        }

        // ==================================================
        // COMPLETE ACCOUNT SYNCHRONIZATION
        // ==================================================

        @Transactional
        public void completeSync(

                        UUID accountId,

                        AtlasSyncStatus syncStatus,

                        String safeMessage) {

                AtlasAccountEntity account = requireAccount(accountId);

                account.setStatus(
                                AtlasAccountStatus.ACTIVE);

                account.setSyncStatus(syncStatus);

                account.setSyncError(

                                syncStatus == AtlasSyncStatus.SUCCESS

                                                ? null

                                                : safeMessage);

                if (syncStatus == AtlasSyncStatus.SUCCESS

                                || syncStatus == AtlasSyncStatus.PARTIAL_SUCCESS) {

                        account.setSyncedAt(
                                        Instant.now());
                }

                accountRepository.save(account);
        }

        // ==================================================
        // MARK ACCOUNT SYNCHRONIZATION FAILED
        // ==================================================

        @Transactional
        public void markFailed(

                        UUID accountId,

                        AtlasAccountStatus accountStatus,

                        String safeMessage) {

                AtlasAccountEntity account = requireAccount(accountId);

                account.setStatus(accountStatus);

                account.setSyncStatus(
                                AtlasSyncStatus.FAILED);

                account.setSyncError(safeMessage);

                // Preserve the last successful validation timestamp.
                // Preserve the last successful synchronization timestamp.

                accountRepository.save(account);
        }

        // ==================================================
        // LOAD ACCOUNT
        // ==================================================

        private AtlasAccountEntity requireAccount(UUID accountId) {

                return accountRepository.findById(accountId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas account",

                                                                accountId));
        }

        // ==================================================
        // CHECK DUPLICATE CREDENTIALS
        // ==================================================

        @Transactional(readOnly = true)
        public void ensureCredentialsAvailable(
                        AtlasCredentials credentials) {

                validateUniqueCredentials(credentials);
        }

        // ==================================================
        // CREATE VALIDATED ACCOUNT
        // ==================================================

        @Transactional
        public AtlasAccountEntity createValidatedAccount(

                        AtlasCreateAccountRequest request,

                        AtlasCredentials credentials) {

                if (request == null

                                || credentials == null

                                || request.authType() != credentials.getAuthType()) {

                        throw new AtlasValidationException(
                                        "Invalid Atlas account creation request");
                }

                // Check again before saving to reduce race conditions.

                validateUniqueCredentials(credentials);

                AtlasAccountEntity account = new AtlasAccountEntity();

                account.setAccountName(
                                request.accountName().trim());

                account.setDescription(
                                request.description() == null

                                                ? null

                                                : request.description().trim());

                account.setAuthType(
                                credentials.getAuthType());

                account.setEnabled(true);

                account.setStatus(
                                AtlasAccountStatus.ACTIVE);

                account.setSyncStatus(
                                AtlasSyncStatus.PENDING);

                account.setLastValidatedAt(
                                Instant.now());

                account.setSyncError(null);

                // Store credentials based on authentication type.

                switch (credentials.getAuthType()) {

                        case API_KEY -> {

                                account.setPublicKey(
                                                credentials.getPublicKey());

                                account.setPrivateKey(

                                                encryptionService.encrypt(
                                                                credentials.getPrivateKey()));

                                account.setClientId(null);

                                account.setClientSecret(null);
                        }

                        case SERVICE_ACCOUNT -> {

                                account.setClientId(
                                                credentials.getClientId());

                                account.setClientSecret(

                                                encryptionService.encrypt(
                                                                credentials.getClientSecret()));

                                account.setPublicKey(null);

                                account.setPrivateKey(null);
                        }
                }

                try {

                        return accountRepository.saveAndFlush(account);

                } catch (DataIntegrityViolationException exception) {

                        throw new AtlasConflictException(

                                        "ATLAS_ACCOUNT_CONFLICT",

                                        "Atlas account could not be saved because of a database constraint conflict");
                }
        }

        // ==================================================
        // VALIDATE UNIQUE CREDENTIALS
        // ==================================================

        private void validateUniqueCredentials(
                        AtlasCredentials credentials) {

                if (credentials == null) {

                        throw new AtlasValidationException(
                                        "Atlas credentials are required");
                }

                switch (credentials.getAuthType()) {

                        case API_KEY -> {

                                if (accountRepository.existsByPublicKey(
                                                credentials.getPublicKey())) {

                                        throw new AtlasConflictException(

                                                        "ATLAS_DUPLICATE_PUBLIC_KEY",

                                                        "An Atlas account with this public key already exists");
                                }
                        }

                        case SERVICE_ACCOUNT -> {

                                if (accountRepository.existsByClientId(
                                                credentials.getClientId())) {

                                        throw new AtlasConflictException(

                                                        "ATLAS_DUPLICATE_CLIENT_ID",

                                                        "An Atlas account with this client ID already exists");
                                }
                        }
                }
        }

        // ==================================================
        // UPDATE ACCOUNT CONFIGURATION
        // ==================================================

        @Transactional
        public AtlasAccountEntity updateAccount(

                        UUID accountId,

                        AtlasUpdateAccountRequest request) {

                AtlasAccountEntity account = requireAccount(accountId);

                if (request.accountName() != null) {

                        String name = request.accountName().trim();

                        if (name.isBlank() || name.length() > 150) {

                                throw new AtlasValidationException(
                                                "Account name is invalid");
                        }

                        account.setAccountName(name);
                }

                if (request.description() != null) {

                        String description = request.description().trim();

                        if (description.length() > 2000) {

                                throw new AtlasValidationException(
                                                "Account description is too long");
                        }

                        account.setDescription(
                                        description.isBlank() ? null : description);
                }

                if (request.enabled() != null) {

                        boolean wasEnabled = account.isEnabled();

                        account.setEnabled(request.enabled());

                        if (!request.enabled()) {

                                account.setStatus(
                                                AtlasAccountStatus.DISABLED);

                        } else if (!wasEnabled) {

                                account.setStatus(
                                                AtlasAccountStatus.PENDING);
                        }
                }

                return accountRepository.saveAndFlush(account);
        }

        // ==================================================
        // CHECK REPLACEMENT CREDENTIALS
        // ==================================================

        @Transactional(readOnly = true)
        public void ensureReplacementCredentialsAvailable(

                        UUID accountId,

                        AtlasCredentials credentials) {

                validateReplacementCredentials(
                                accountId,
                                credentials);
        }

        // ==================================================
        // REPLACE VALIDATED CREDENTIALS
        // ==================================================

        @Transactional
        public AtlasAccountEntity replaceValidatedCredentials(

                        UUID accountId,

                        AtlasCredentials credentials) {

                AtlasAccountEntity account = requireAccount(accountId);

                if (!account.isEnabled()) {

                        throw new AtlasConflictException(
                                        "Atlas account is disabled");
                }

                validateReplacementCredentials(
                                accountId,
                                credentials);

                account.setAuthType(
                                credentials.getAuthType());

                switch (credentials.getAuthType()) {

                        case API_KEY -> {

                                account.setPublicKey(
                                                credentials.getPublicKey());

                                account.setPrivateKey(
                                                encryptionService.encrypt(
                                                                credentials.getPrivateKey()));

                                account.setClientId(null);

                                account.setClientSecret(null);
                        }

                        case SERVICE_ACCOUNT -> {

                                account.setClientId(
                                                credentials.getClientId());

                                account.setClientSecret(
                                                encryptionService.encrypt(
                                                                credentials.getClientSecret()));

                                account.setPublicKey(null);

                                account.setPrivateKey(null);
                        }
                }

                account.setStatus(
                                AtlasAccountStatus.ACTIVE);

                account.setSyncStatus(
                                AtlasSyncStatus.PENDING);

                account.setSyncError(null);

                account.setLastValidatedAt(
                                Instant.now());

                // Previous inventory may belong to the old credentials.
                // A new synchronization is required.

                account.setSyncedAt(null);

                try {

                        return accountRepository.saveAndFlush(account);

                } catch (DataIntegrityViolationException exception) {

                        throw new AtlasConflictException(

                                        "ATLAS_ACCOUNT_CONFLICT",

                                        "Atlas credentials could not be saved because of a database constraint conflict");
                }
        }

        // ==================================================
        // RECORD CREDENTIAL VALIDATION RESULT
        // ==================================================

        @Transactional
        public AtlasAccountEntity recordValidation(

                        UUID accountId,

                        AtlasAccountStatus status,

                        boolean valid) {

                AtlasAccountEntity account = requireAccount(accountId);

                account.setStatus(status);

                if (valid) {

                        account.setLastValidatedAt(
                                        Instant.now());
                }

                // Credential validation is independent of resource sync.
                // Do not modify syncStatus, syncError or syncedAt.

                return accountRepository.saveAndFlush(account);
        }

        // ==================================================
        // VALIDATE REPLACEMENT CREDENTIAL UNIQUENESS
        // ==================================================

        private void validateReplacementCredentials(

                        UUID accountId,

                        AtlasCredentials credentials) {

                if (credentials == null

                                || !Objects.equals(
                                                accountId,
                                                credentials.getAccountId())) {

                        throw new AtlasValidationException(
                                        "Invalid replacement credential scope");
                }

                switch (credentials.getAuthType()) {

                        case API_KEY -> {

                                if (accountRepository.existsByPublicKeyAndIdNot(

                                                credentials.getPublicKey(),

                                                accountId)) {

                                        throw new AtlasConflictException(

                                                        "ATLAS_DUPLICATE_PUBLIC_KEY",

                                                        "This public key belongs to another Atlas account");
                                }
                        }

                        case SERVICE_ACCOUNT -> {

                                if (accountRepository.existsByClientIdAndIdNot(

                                                credentials.getClientId(),

                                                accountId)) {

                                        throw new AtlasConflictException(

                                                        "ATLAS_DUPLICATE_CLIENT_ID",

                                                        "This client ID belongs to another Atlas account");
                                }
                        }
                }
        }
}