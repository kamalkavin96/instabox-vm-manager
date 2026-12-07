package com.kamalkavin96.backend.tailscale.services;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.client.TailscaleAccountApiClient;
import com.kamalkavin96.backend.tailscale.dto.request.TailscaleAccountRequest;
import com.kamalkavin96.backend.tailscale.dto.response.*;
import com.kamalkavin96.backend.tailscale.entity.TailscaleAccountEntity;
import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;
import com.kamalkavin96.backend.tailscale.mapper.TailscaleAccountMapper;
import com.kamalkavin96.backend.tailscale.model.TailscaleCredentials;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAccountRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAuthKeyRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleDeviceRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleDnsRepository;
import com.kamalkavin96.backend.tailscale.security.TailscaleEncryptionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TailscaleAccountService {

        private final TailscaleAccountRepository repository;

        private final TailscaleAccountApiClient accountApiClient;

        private final TailscaleCredentialService credentialService;

        private final TailscaleEncryptionService encryptionService;

        private final TailscaleDeviceRepository deviceRepository;
        private final TailscaleAuthKeyRepository authKeyRepository;
        private final TailscaleDnsRepository dnsRepository;

        public TailscaleAccountResponse createAccount(
                        TailscaleAccountRequest request) {

                validateRequest(request);

                if (repository.existsByTailnet(request.tailnet())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Tailnet is already registered");
                }

                TailscaleVerificationResponse verification = verifyNewCredentials(request);

                TailscaleAccountEntity entity = new TailscaleAccountEntity();

                entity.setTailnet(request.tailnet());

                entity.setCreatedAt(now());

                applyCredentials(entity, request);

                applyVerification(entity, verification);

                return TailscaleAccountMapper.toResponse(
                                repository.saveAndFlush(entity));
        }

        public TailscaleAccountResponse updateAccount(
                        Long accountId,
                        TailscaleAccountRequest request) {

                validateRequest(request);

                TailscaleAccountEntity entity = findAccount(accountId);

                if (!entity.getTailnet().equals(request.tailnet())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Tailnet identifier cannot be changed");
                }

                TailscaleVerificationResponse verification = verifyNewCredentials(request);

                applyCredentials(entity, request);

                applyVerification(entity, verification);

                TailscaleAccountEntity saved = repository.saveAndFlush(entity);

                credentialService.invalidate(accountId);

                return TailscaleAccountMapper.toResponse(saved);
        }

        public List<TailscaleAccountResponse> getAllAccounts() {

                return repository.findAllByOrderByAccountNameAsc()
                                .stream()
                                .map(TailscaleAccountMapper::toResponse)
                                .toList();
        }

        public TailscaleAccountResponse getAccount(
                        Long accountId) {

                return TailscaleAccountMapper.toResponse(
                                findAccount(accountId));
        }

        public TailscaleAccountResponse getAccountByTailnet(
                        String tailnet) {

                return repository.findByTailnet(tailnet)
                                .map(TailscaleAccountMapper::toResponse)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Tailnet not registered"));
        }

        public TailscaleVerificationResponse verifyNewCredentials(
                        TailscaleAccountRequest request) {

                validateRequest(request);

                TailscaleCredentials credentials = credentialService.toCredentials(request);

                String accessToken = credentialService.getAccessToken(credentials);

                int deviceCount = accountApiClient.getDeviceCount(
                                request.tailnet(),
                                accessToken);

                return new TailscaleVerificationResponse(
                                true,
                                request.tailnet(),
                                deviceCount,
                                "Credentials verified successfully",
                                now());
        }

        public TailscaleVerificationResponse verifyAccount(
                        Long accountId) {

                TailscaleAccountEntity entity = findAccount(accountId);

                try {

                        // Force fresh OAuth authentication for verification.
                        credentialService.invalidate(accountId);

                        String token = credentialService.getAccessToken(
                                        credentialService.toCredentials(entity));

                        int deviceCount = accountApiClient.getDeviceCount(
                                        entity.getTailnet(),
                                        token);

                        TailscaleVerificationResponse verification = new TailscaleVerificationResponse(
                                        true,
                                        entity.getTailnet(),
                                        deviceCount,
                                        "Credentials verified successfully",
                                        now());

                        applyVerification(entity, verification);

                        repository.saveAndFlush(entity);

                        return verification;

                } catch (RestClientResponseException exception) {

                        int status = exception.getStatusCode().value();

                        if (status == 401 || status == 403) {

                                entity.setCredentialsVerified(false);

                                entity.setUpdatedAt(now());

                                repository.saveAndFlush(entity);

                                credentialService.invalidate(accountId);
                        }

                        throw exception;
                }
        }

        public TailscaleAccountResponse syncAccount(
                        Long accountId) {

                verifyAccount(accountId);

                return getAccount(accountId);
        }

        public TailscaleSyncResponse syncAllAccounts() {

                List<TailscaleAccountEntity> accounts = repository.findAllByOrderByAccountNameAsc();

                List<TailscaleSyncResponse.SyncFailure> failures = new ArrayList<>();

                int successful = 0;

                for (TailscaleAccountEntity account : accounts) {

                        try {

                                syncAccount(account.getId());

                                successful++;

                        } catch (Exception exception) {

                                failures.add(
                                                new TailscaleSyncResponse.SyncFailure(
                                                                account.getId(),
                                                                account.getAccountName(),
                                                                safeError(exception)));
                        }
                }

                String status;

                if (accounts.isEmpty()) {

                        status = "EMPTY";

                } else if (failures.isEmpty()) {

                        status = "SUCCESS";

                } else if (successful == 0) {

                        status = "FAILED";

                } else {

                        status = "PARTIAL_SUCCESS";
                }

                return new TailscaleSyncResponse(
                                status,
                                accounts.size(),
                                successful,
                                failures.size(),
                                failures);
        }

        @Transactional
        public void deleteAccount(Long accountId) {

                TailscaleAccountEntity account = repository.findByIdForUpdate(accountId)

                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Tailscale account not found"));

                dnsRepository.deleteByAccountId(accountId);

                deviceRepository.deleteByAccountId(accountId);

                authKeyRepository.deleteByAccountId(accountId);

                repository.delete(account);

                credentialService.invalidate(accountId);
        }

        private void applyCredentials(
                        TailscaleAccountEntity entity,
                        TailscaleAccountRequest request) {

                entity.setAccountName(request.accountName());

                entity.setAuthenticationType(
                                request.authenticationType());

                entity.setEncryptedApiToken(null);

                entity.setEncryptedOAuthClientId(null);

                entity.setEncryptedOAuthClientSecret(null);

                entity.setTokenExpiresAt(null);

                switch (request.authenticationType()) {

                        case API_TOKEN -> {

                                entity.setEncryptedApiToken(
                                                encryptionService.encrypt(
                                                                request.apiToken()));

                                entity.setTokenExpiresAt(
                                                request.tokenExpiresAt());
                        }

                        case OAUTH_CLIENT -> {

                                entity.setEncryptedOAuthClientId(
                                                encryptionService.encrypt(
                                                                request.oauthClientId()));

                                entity.setEncryptedOAuthClientSecret(
                                                encryptionService.encrypt(
                                                                request.oauthClientSecret()));
                        }
                }

                entity.setUpdatedAt(now());
        }

        private void applyVerification(
                        TailscaleAccountEntity entity,
                        TailscaleVerificationResponse verification) {

                entity.setCredentialsVerified(
                                verification.verified());

                entity.setDeviceCount(
                                verification.deviceCount());

                entity.setVerifiedAt(
                                verification.verifiedAt());

                entity.setSyncedAt(now());

                entity.setUpdatedAt(now());
        }

        private void validateRequest(
                        TailscaleAccountRequest request) {

                if ("-".equals(request.tailnet())) {

                        throw new IllegalArgumentException(
                                        "Explicit Tailnet identifier is required");
                }

                if (request.authenticationType() == TailscaleAuthenticationType.API_TOKEN) {

                        if (!StringUtils.hasText(request.apiToken())) {

                                throw new IllegalArgumentException(
                                                "API access token is required");
                        }

                        if (request.tokenExpiresAt() != null &&
                                        !request.tokenExpiresAt().isAfter(now())) {

                                throw new IllegalArgumentException(
                                                "API access token expiration is in the past");
                        }

                } else {

                        if (!StringUtils.hasText(request.oauthClientId()) ||
                                        !StringUtils.hasText(request.oauthClientSecret())) {

                                throw new IllegalArgumentException(
                                                "OAuth client ID and secret are required");
                        }
                }
        }

        private TailscaleAccountEntity findAccount(
                        Long accountId) {

                return repository.findById(accountId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Tailscale account not found"));
        }

        private String safeError(Exception exception) {

                if (exception instanceof RestClientResponseException ex) {

                        return "Tailscale API returned HTTP " +
                                        ex.getStatusCode().value();
                }

                return "Account synchronization failed";
        }

        private OffsetDateTime now() {

                return OffsetDateTime.now(ZoneOffset.UTC);
        }
}