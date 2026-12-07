package com.kamalkavin96.backend.gcp.security;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.google.auth.oauth2.ServiceAccountCredentials;
import com.kamalkavin96.backend.gcp.entity.organization.GcpAccountEntity;
import com.kamalkavin96.backend.gcp.repository.organization.GcpAccountRepository;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class GcpAuthenticationService {

    private static final String CLOUD_SCOPE =
            "https://www.googleapis.com/auth/cloud-platform";

    private static final String TOKEN_URI =
            "https://oauth2.googleapis.com/token";

    private final GcpAccountRepository accountRepository;

    private final GcpEncryptionService encryptionService;

    private final ObjectMapper objectMapper;

    private final ConcurrentHashMap<Long, CachedCredentials>
            credentialCache = new ConcurrentHashMap<>();

    public ServiceAccountCredentials createCredentials(String json) {

        try {

            JsonNode node = objectMapper.readTree(json);

            if (!"service_account".equals(
                    node.path("type").asText())) {

                throw new IllegalArgumentException(
                        "Only service account credentials are supported"
                );
            }

            if (!TOKEN_URI.equals(node.path("token_uri").asText())) {

                throw new IllegalArgumentException(
                        "Unsupported Google token endpoint"
                );
            }

            ServiceAccountCredentials credentials =
                    ServiceAccountCredentials.fromStream(
                            new ByteArrayInputStream(
                                    json.getBytes(StandardCharsets.UTF_8)
                            )
                    );

            return (ServiceAccountCredentials) credentials
                    .createScoped(List.of(CLOUD_SCOPE));

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Google service account credentials"
            );
        }
    }

    public String getAccessToken(Long accountId) {

        GcpAccountEntity account = accountRepository
                .findById(accountId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "GCP account not found"
                ));

        CachedCredentials cached = credentialCache.compute(
                accountId,
                (id, existing) -> {

                    if (existing != null
                            && existing.version().equals(
                                    account.getVersion())) {

                        return existing;
                    }

                    String json = encryptionService.decrypt(
                            account.getEncryptedCredentials()
                    );

                    return new CachedCredentials(
                            account.getVersion(),
                            createCredentials(json)
                    );
                }
        );

        return getAccessToken(cached.credentials());
    }

    public String getAccessToken(
            ServiceAccountCredentials credentials) {

        try {

            credentials.refreshIfExpired();

            if (credentials.getAccessToken() == null) {
                credentials.refresh();
            }

            return credentials.getAccessToken()
                    .getTokenValue();

        } catch (IOException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to obtain Google access token"
            );
        }
    }

    public void invalidate(Long accountId) {

        credentialCache.remove(accountId);
    }

    private record CachedCredentials(
            Long version,
            ServiceAccountCredentials credentials
    ) {
    }
}