package com.kamalkavin96.backend.tailscale.services;

import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.client.TailscaleOAuthApiClient;
import com.kamalkavin96.backend.tailscale.client.TailscaleOAuthApiClient.OAuthAccessToken;
import com.kamalkavin96.backend.tailscale.dto.request.TailscaleAccountRequest;
import com.kamalkavin96.backend.tailscale.entity.TailscaleAccountEntity;
import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;
import com.kamalkavin96.backend.tailscale.model.TailscaleCredentials;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAccountRepository;
import com.kamalkavin96.backend.tailscale.security.TailscaleEncryptionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TailscaleCredentialService {

    private final TailscaleAccountRepository repository;

    private final TailscaleEncryptionService encryptionService;

    private final TailscaleOAuthApiClient oauthApiClient;

    private final ConcurrentHashMap<Long, CachedToken>
            tokenCache = new ConcurrentHashMap<>();

    public TailscaleCredentials getCredentials(Long accountId) {

        return toCredentials(findAccount(accountId));
    }

    public TailscaleCredentials toCredentials(
            TailscaleAccountEntity entity) {

        return new TailscaleCredentials(
                entity.getTailnet(),
                entity.getAuthenticationType(),
                encryptionService.decrypt(
                        entity.getEncryptedApiToken()
                ),
                encryptionService.decrypt(
                        entity.getEncryptedOAuthClientId()
                ),
                encryptionService.decrypt(
                        entity.getEncryptedOAuthClientSecret()
                )
        );
    }

    public TailscaleCredentials toCredentials(
            TailscaleAccountRequest request) {

        return new TailscaleCredentials(
                request.tailnet(),
                request.authenticationType(),
                request.apiToken(),
                request.oauthClientId(),
                request.oauthClientSecret()
        );
    }

    public String getAccessToken(Long accountId) {

        TailscaleAccountEntity entity =
                findAccount(accountId);

        TailscaleCredentials credentials =
                toCredentials(entity);

        if (credentials.authenticationType()
                == TailscaleAuthenticationType.API_TOKEN) {

            return credentials.apiToken();
        }

        CachedToken cached = tokenCache.compute(
                accountId,
                (id, existing) -> {

                    if (existing != null &&
                            Objects.equals(
                                    existing.version(),
                                    entity.getVersion()
                            ) &&
                            existing.token().isValid()) {

                        return existing;
                    }

                    return new CachedToken(
                            entity.getVersion(),
                            oauthApiClient.generateAccessToken(
                                    credentials.oauthClientId(),
                                    credentials.oauthClientSecret()
                            )
                    );
                }
        );

        return cached.token().accessToken();
    }

    public String getAccessToken(
            TailscaleCredentials credentials) {

        return switch (credentials.authenticationType()) {

            case API_TOKEN -> credentials.apiToken();

            case OAUTH_CLIENT ->
                    oauthApiClient.generateAccessToken(
                            credentials.oauthClientId(),
                            credentials.oauthClientSecret()
                    ).accessToken();
        };
    }

    public void invalidate(Long accountId) {

        tokenCache.remove(accountId);
    }

    private TailscaleAccountEntity findAccount(
            Long accountId) {

        return repository.findById(accountId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Tailscale account not found"
                        )
                );
    }

    private record CachedToken(

            Long version,

            OAuthAccessToken token

    ) {
    }
}