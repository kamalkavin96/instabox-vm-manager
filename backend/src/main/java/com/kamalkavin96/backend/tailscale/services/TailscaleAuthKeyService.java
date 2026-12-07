package com.kamalkavin96.backend.tailscale.services;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.client.TailscaleAuthKeyApiClient;
import com.kamalkavin96.backend.tailscale.dto.request.authkey.TailscaleAuthKeyCreateRequest;
import com.kamalkavin96.backend.tailscale.dto.response.authkey.*;
import com.kamalkavin96.backend.tailscale.entity.*;
import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;
import com.kamalkavin96.backend.tailscale.mapper.TailscaleAuthKeyMapper;
import com.kamalkavin96.backend.tailscale.repository.*;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.JsonNode;

@Slf4j
@Service
@RequiredArgsConstructor
public class TailscaleAuthKeyService {

    private final TailscaleAuthKeyApiClient apiClient;

    private final TailscaleAuthKeyRepository repository;

    private final TailscaleAccountRepository accountRepository;

    private final TailscaleAuthKeyPersistenceService persistenceService;

    private final TailscaleAuthKeyMapper mapper;

    public List<TailscaleAuthKeyResponse> getAllKeys() {

        return repository

            .findAllByOrderByKeyCreatedAtDesc()

            .stream()

            .map(mapper::toResponse)

            .toList();
    }

    public List<TailscaleAuthKeyResponse> getKeysByAccount(
            Long accountId) {

        return repository

            .findByAccountIdOrderByKeyCreatedAtDesc(accountId)

            .stream()

            .map(mapper::toResponse)

            .toList();
    }

    public TailscaleAuthKeyResponse getKeyById(Long id) {

        return repository.findById(id)

            .map(mapper::toResponse)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Auth key not found"
                )
            );
    }

    public TailscaleAuthKeyResponse getKey(
            Long accountId,
            String keyId) {

        return mapper.toResponse(
            findKey(accountId, keyId)
        );
    }

    public TailscaleAuthKeyResponse getLiveDetails(
            Long accountId,
            String keyId) {

        findKey(accountId, keyId);

        JsonNode response =
            apiClient.getKey(accountId, keyId);

        return mapper.toResponse(
            mapper.toEntity(accountId, response)
        );
    }

    public TailscaleAuthKeyCreatedResponse createKey(
            Long accountId,
            TailscaleAuthKeyCreateRequest request) {

        TailscaleAccountEntity account =
            accountRepository.findById(accountId)

                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Tailscale account not found"
                    )
                );

        if (account.getAuthenticationType() ==
                TailscaleAuthenticationType.OAUTH_CLIENT &&
                request.tags().isEmpty()) {

            throw new IllegalArgumentException(
                "OAuth auth key generation requires device tags"
            );
        }

        JsonNode response =
            apiClient.createKey(accountId, request);

        String secret = response.path("key").asText("");

        if (!secret.startsWith("tskey-auth-")) {

            throw new IllegalStateException(
                "Tailscale did not return an auth key secret"
            );
        }

        TailscaleAuthKeyResponse metadata = null;

        boolean metadataSaved = false;

        try {

            TailscaleAuthKeyEntity entity =
                mapper.toEntity(accountId, response);

            metadata = mapper.toResponse(entity);

            entity = persistenceService.upsert(entity);

            metadata = mapper.toResponse(entity);

            metadataSaved = true;

        } catch (Exception exception) {

            // Never log the response, secret or exception body.

            log.warn(
                "Auth key created but metadata persistence failed. accountId={}",
                accountId
            );
        }

        return new TailscaleAuthKeyCreatedResponse(

            secret,

            metadata,

            metadataSaved
        );
    }

    public int syncKeys(Long accountId) {

        List<String> keyIds =
            apiClient.getKeyIds(accountId);

        List<TailscaleAuthKeyEntity> entities =
            new ArrayList<>();

        for (String keyId : keyIds) {

            try {

                JsonNode details =
                    apiClient.getKey(accountId, keyId);

                if (!mapper.isAuthKey(details)) {
                    continue;
                }

                TailscaleAuthKeyEntity entity =
                    mapper.toEntity(accountId, details);

                if (!keyId.equals(entity.getKeyId())) {

                    throw new IllegalStateException(
                        "Unexpected auth key identifier"
                    );
                }

                entities.add(entity);

            } catch (RestClientResponseException exception) {

                int status =
                    exception.getStatusCode().value();

                // A listed credential may be outside the
                // current token's detail permissions or may
                // disappear during synchronization.

                if (status == 403 || status == 404) {

                    log.debug(
                        "Skipping inaccessible key metadata. accountId={}",
                        accountId
                    );

                    continue;
                }

                throw exception;
            }
        }

        return persistenceService.saveAll(

            accountId,

            entities,

            new HashSet<>(keyIds)
        );
    }

    public TailscaleAuthKeyResponse syncKey(
            Long accountId,
            String keyId) {

        findKey(accountId, keyId);

        JsonNode response =
            apiClient.getKey(accountId, keyId);

        TailscaleAuthKeyEntity entity =
            mapper.toEntity(accountId, response);

        if (!keyId.equals(entity.getKeyId())) {

            throw new IllegalStateException(
                "Unexpected auth key identifier"
            );
        }

        return mapper.toResponse(
            persistenceService.upsert(entity)
        );
    }

    public TailscaleAuthKeySyncResponse syncAllKeys() {

        List<TailscaleAccountEntity> accounts =
            accountRepository.findAllByOrderByAccountNameAsc();

        List<TailscaleAuthKeySyncResponse.SyncFailure> failures =
            new ArrayList<>();

        int successfulAccounts = 0;

        int synchronizedKeys = 0;

        for (TailscaleAccountEntity account : accounts) {

            try {

                synchronizedKeys += syncKeys(
                    account.getId()
                );

                successfulAccounts++;

            } catch (Exception exception) {

                failures.add(
                    new TailscaleAuthKeySyncResponse.SyncFailure(

                        account.getId(),

                        account.getAccountName(),

                        safeError(exception)
                    )
                );
            }
        }

        String status = accounts.isEmpty()

            ? "EMPTY"

            : failures.isEmpty()

                ? "SUCCESS"

                : successfulAccounts == 0

                    ? "FAILED"

                    : "PARTIAL_SUCCESS";

        return new TailscaleAuthKeySyncResponse(

            status,

            accounts.size(),

            successfulAccounts,

            failures.size(),

            synchronizedKeys,

            failures
        );
    }

    public void revokeKey(
            Long accountId,
            String keyId) {

        TailscaleAuthKeyEntity entity =
            findKey(accountId, keyId);

        if ("REVOKED".equals(entity.getStatus())) {
            return;
        }

        JsonNode remoteKey =
            apiClient.getKey(accountId, keyId);

        if (!mapper.isAuthKey(remoteKey) ||
                !keyId.equals(remoteKey.path("id").asText())) {

            throw new IllegalArgumentException(
                "Only recognized authentication keys can be revoked"
            );
        }

        apiClient.revokeKey(accountId, keyId);

        persistenceService.markRevoked(
            accountId,
            keyId
        );
    }

    private TailscaleAuthKeyEntity findKey(
            Long accountId,
            String keyId) {

        return repository

            .findByAccountIdAndKeyId(
                accountId,
                keyId
            )

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Auth key not found"
                )
            );
    }

    private String safeError(Exception exception) {

        if (exception instanceof RestClientResponseException ex) {

            return "Tailscale API returned HTTP " +
                ex.getStatusCode().value();
        }

        return "Auth key synchronization failed";
    }
}