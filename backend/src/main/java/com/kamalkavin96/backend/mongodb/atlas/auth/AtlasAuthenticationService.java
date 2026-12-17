package com.kamalkavin96.backend.mongodb.atlas.auth;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;
import com.kamalkavin96.backend.mongodb.atlas.security.AtlasEncryptionService;

import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;

import org.springframework.stereotype.Service;

import org.springframework.web.client.RestClient;

import java.net.URI;
import java.util.UUID;

@Service
public class AtlasAuthenticationService {

    private final AtlasDigestAuthProvider digestAuthProvider;

    private final AtlasTokenCache tokenCache;

    private final AtlasEncryptionService encryptionService;

    private final CloseableHttpClient httpClient;

    private final URI atlasBaseUri;

    public AtlasAuthenticationService(

            AtlasDigestAuthProvider digestAuthProvider,

            AtlasTokenCache tokenCache,

            AtlasEncryptionService encryptionService,

            @Qualifier("atlasHttpClient") CloseableHttpClient httpClient,

            AtlasProperties properties) {

        this.digestAuthProvider = digestAuthProvider;

        this.tokenCache = tokenCache;

        this.encryptionService = encryptionService;

        this.httpClient = httpClient;

        this.atlasBaseUri = URI.create(
                properties.getApi().getBaseUrl());

        validateRequestTarget(atlasBaseUri);
    }

    // Resolve Stored Account Credentials

    public AtlasCredentials resolveCredentials(
            AtlasAccountEntity account) {

        return AtlasCredentials.fromAccount(

                account,

                encryptionService);
    }

    // Apply Authentication To RestClient Builder

    public RestClient.Builder authenticate(

            RestClient.Builder builder,

            AtlasCredentials credentials) {

        if (builder == null) {

            throw new AtlasValidationException(
                    "Atlas REST client builder is required");
        }

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }

        return switch (credentials.getAuthType()) {

            case API_KEY -> configureDigestAuthentication(

                    builder,

                    credentials);

            case SERVICE_ACCOUNT -> configureOAuthAuthentication(

                    builder,

                    credentials);
        };
    }

    // Configure HTTP Digest Authentication

    private RestClient.Builder configureDigestAuthentication(

            RestClient.Builder builder,

            AtlasCredentials credentials) {

        return builder.requestFactory(

                digestAuthProvider.createRequestFactory(
                        credentials));
    }

    // Configure OAuth Authentication

    private RestClient.Builder configureOAuthAuthentication(

            RestClient.Builder builder,

            AtlasCredentials credentials) {

        HttpComponentsClientHttpRequestFactory requestFactory = new HttpComponentsClientHttpRequestFactory(
                httpClient);

        return builder

                .requestFactory(requestFactory)

                .requestInterceptor(

                        (request, body, execution) -> {

                            validateRequestTarget(
                                    request.getURI());

                            String accessToken = tokenCache.getAccessToken(
                                    credentials);

                            request.getHeaders()
                                    .setBearerAuth(accessToken);

                            var response = execution.execute(
                                    request,
                                    body);

                            if (response.getStatusCode().value() == 401) {

                                tokenCache.invalidateIfMatches(

                                        credentials.getAccountId(),

                                        accessToken);
                            }

                            return response;
                        });
    }

    // Invalidate Cached Account Token

    public void invalidateToken(UUID accountId) {

        tokenCache.invalidate(accountId);
    }

    // Validate Request Destination

    private void validateRequestTarget(URI uri) {

        int port = uri.getPort() == -1
                ? 443
                : uri.getPort();

        int configuredPort = atlasBaseUri.getPort() == -1

                ? 443

                : atlasBaseUri.getPort();

        boolean validTarget =

                "https".equalsIgnoreCase(
                        uri.getScheme())

                        && atlasBaseUri.getHost() != null

                        && atlasBaseUri.getHost()
                                .equalsIgnoreCase(uri.getHost())

                        && port == configuredPort

                        && uri.getUserInfo() == null

                        && uri.getFragment() == null;

        if (!validTarget) {

            throw new AtlasValidationException(
                    "Invalid Atlas API request destination");
        }
    }
}