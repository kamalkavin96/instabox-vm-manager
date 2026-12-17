package com.kamalkavin96.backend.mongodb.atlas.auth;

import com.kamalkavin96.backend.mongodb.atlas.auth.dto.AtlasOAuthTokenResponse;
import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasAuthenticationException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.http.MediaType;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;

import org.springframework.stereotype.Component;

import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.nio.charset.StandardCharsets;

@Component
public class AtlasOAuthAuthProvider {

    private final RestClient restClient;

    private final URI tokenUri;

    public AtlasOAuthAuthProvider(

            @Qualifier("atlasHttpClient") CloseableHttpClient httpClient,

            AtlasProperties properties) {

        this.tokenUri = validateTokenUri(
                properties.getApi().getOauthTokenUrl());

        HttpComponentsClientHttpRequestFactory requestFactory = new HttpComponentsClientHttpRequestFactory(
                httpClient);

        this.restClient = RestClient.builder()

                .requestFactory(requestFactory)

                .build();
    }

    // Generate OAuth Access Token

    public AtlasOAuthTokenResponse generateToken(
            AtlasCredentials credentials) {

        validateCredentials(credentials);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();

        form.add(
                "grant_type",
                "client_credentials");

        try {

            AtlasOAuthTokenResponse response = restClient.post()

                    .uri(tokenUri)

                    .headers(headers -> {

                        headers.setBasicAuth(
                                credentials.getClientId(),
                                credentials.getClientSecret(),
                                StandardCharsets.UTF_8);

                        headers.setCacheControl(
                                "no-cache");
                    })

                    .contentType(
                            MediaType.APPLICATION_FORM_URLENCODED)

                    .accept(
                            MediaType.APPLICATION_JSON)

                    .body(form)

                    .retrieve()

                    .body(
                            AtlasOAuthTokenResponse.class);

            validateTokenResponse(response);

            return response;

        } catch (RestClientResponseException exception) {

            int status = exception.getStatusCode().value();

            if (status == 400 || status == 401) {

                throw new AtlasAuthenticationException(
                        "Atlas OAuth token request was rejected");
            }

            if (status == 403) {

                throw new AtlasApiException(
                        status,
                        "Atlas OAuth access denied");
            }

            throw new AtlasApiException(
                    status,
                    "Atlas OAuth token generation failed");

        } catch (ResourceAccessException exception) {

            throw new AtlasApiException(
                    503,
                    "Unable to connect to Atlas OAuth endpoint");

        } catch (RestClientException exception) {

            throw new AtlasApiException(
                    502,
                    "Unable to process Atlas OAuth response");
        }
    }

    // Validate Authentication Type

    private void validateCredentials(
            AtlasCredentials credentials) {

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }

        if (!credentials.isServiceAccount()) {

            throw new AtlasValidationException(
                    "Service account credentials are required");
        }
    }

    // Validate Token Response

    private void validateTokenResponse(
            AtlasOAuthTokenResponse response) {

        if (response == null
                || response.accessToken() == null
                || response.accessToken().isBlank()
                || response.expiresIn() == null
                || response.expiresIn() <= 0
                || !"Bearer".equalsIgnoreCase(
                        response.tokenType())) {

            throw new AtlasApiException(
                    502,
                    "Atlas returned an invalid OAuth token response");
        }
    }

    // Validate OAuth Token Endpoint

    private URI validateTokenUri(String tokenUrl) {

        URI uri = URI.create(tokenUrl);

        int port = uri.getPort() == -1
                ? 443
                : uri.getPort();

        if (!"https".equalsIgnoreCase(uri.getScheme())

                || !"cloud.mongodb.com".equalsIgnoreCase(
                        uri.getHost())

                || port != 443

                || !"/api/oauth/token".equals(
                        uri.getPath())

                || uri.getUserInfo() != null

                || uri.getQuery() != null

                || uri.getFragment() != null) {

            throw new IllegalStateException(
                    "Invalid Atlas OAuth token endpoint");
        }

        return uri;
    }
}