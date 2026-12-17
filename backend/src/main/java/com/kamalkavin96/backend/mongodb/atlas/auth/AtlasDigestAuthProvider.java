package com.kamalkavin96.backend.mongodb.atlas.auth;

import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import org.apache.hc.client5.http.auth.AuthScope;
import org.apache.hc.client5.http.auth.UsernamePasswordCredentials;

import org.apache.hc.client5.http.impl.auth.BasicCredentialsProvider;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;

import org.apache.hc.client5.http.protocol.HttpClientContext;

import org.apache.hc.core5.http.HttpHost;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;

import org.springframework.stereotype.Component;

import java.net.URI;

import java.util.List;

@Component
public class AtlasDigestAuthProvider {

    private final CloseableHttpClient httpClient;

    private final HttpHost atlasHost;

    public AtlasDigestAuthProvider(

            @Qualifier("atlasHttpClient") CloseableHttpClient httpClient,

            AtlasProperties properties) {

        this.httpClient = httpClient;

        this.atlasHost = resolveAtlasHost(
                properties.getApi().getBaseUrl());
    }

    // Create Account-Specific Request Factory

    public HttpComponentsClientHttpRequestFactory createRequestFactory(
            AtlasCredentials credentials) {

        validateCredentials(credentials);

        HttpComponentsClientHttpRequestFactory factory = new HttpComponentsClientHttpRequestFactory(
                httpClient);

        factory.setHttpContextFactory(
                (httpMethod, uri) -> {

                    validateRequestTarget(uri);

                    return createHttpContext(
                            credentials);
                });

        return factory;
    }

    // Create Isolated Authentication Context

    private HttpClientContext createHttpContext(
            AtlasCredentials credentials) {

        BasicCredentialsProvider credentialsProvider = new BasicCredentialsProvider();

        AuthScope authScope = new AuthScope(

                atlasHost.getSchemeName(),

                atlasHost.getHostName(),

                atlasHost.getPort(),

                null,

                "Digest");

        UsernamePasswordCredentials httpCredentials = new UsernamePasswordCredentials(

                credentials.getPublicKey(),

                credentials.getPrivateKey()
                        .toCharArray());

        credentialsProvider.setCredentials(
                authScope,
                httpCredentials);

        HttpClientContext context = HttpClientContext.create();

        context.setCredentialsProvider(
                credentialsProvider);

        return context;
    }

    // Validate Authentication Type

    private void validateCredentials(
            AtlasCredentials credentials) {

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }

        if (!credentials.isApiKey()) {

            throw new AtlasValidationException(
                    "API key authentication is required for Digest authentication");
        }
    }

    // Resolve Configured Atlas Host

    private HttpHost resolveAtlasHost(
            String baseUrl) {

        URI uri = URI.create(baseUrl);

        if (!"https".equalsIgnoreCase(uri.getScheme())
                || uri.getHost() == null
                || uri.getUserInfo() != null
                || uri.getQuery() != null
                || uri.getFragment() != null) {

            throw new IllegalStateException(
                    "Atlas API base URL must be a valid HTTPS URL");
        }

        int port = uri.getPort() == -1
                ? 443
                : uri.getPort();

        return new HttpHost(
                "https",
                uri.getHost(),
                port);
    }

    // Prevent Requests To Unexpected Hosts

    private void validateRequestTarget(
            URI uri) {

        int port = uri.getPort() == -1
                ? 443
                : uri.getPort();

        boolean validTarget =

                "https".equalsIgnoreCase(
                        uri.getScheme())

                        && atlasHost.getHostName()
                                .equalsIgnoreCase(
                                        uri.getHost())

                        && atlasHost.getPort() == port

                        && uri.getUserInfo() == null;

        if (!validTarget) {

            throw new AtlasValidationException(
                    "Invalid Atlas API request destination");
        }
    }
}