package com.kamalkavin96.backend.mongodb.atlas.config;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasAuthenticationService;
import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import org.springframework.stereotype.Component;

import org.springframework.web.client.RestClient;

import org.springframework.web.util.DefaultUriBuilderFactory;

@Component
public class AtlasRestClientConfig {

    private final AtlasProperties properties;

    private final AtlasAuthenticationService authenticationService;

    public AtlasRestClientConfig(

            AtlasProperties properties,

            AtlasAuthenticationService authenticationService) {

        this.properties = properties;

        this.authenticationService = authenticationService;
    }

    // Create Client With Default Media Type

    public RestClient createClient(
            AtlasCredentials credentials) {

        return createClient(

                credentials,

                properties.getApi().getMediaType());
    }

    // Create Client With Endpoint-Specific Media Type

    public RestClient createClient(

            AtlasCredentials credentials,

            String mediaType) {

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }

        MediaType acceptMediaType = resolveMediaType(mediaType);

        DefaultUriBuilderFactory uriBuilderFactory = new DefaultUriBuilderFactory(
                properties.getApi().getBaseUrl());

        uriBuilderFactory.setEncodingMode(
                DefaultUriBuilderFactory.EncodingMode.TEMPLATE_AND_VALUES);

        RestClient.Builder builder = RestClient.builder()

                .uriBuilderFactory(uriBuilderFactory)

                .defaultHeader(
                        HttpHeaders.ACCEPT,
                        acceptMediaType.toString());

        return authenticationService.authenticate(

                builder,

                credentials

        ).build();
    }

    // Resolve Media Type

    private MediaType resolveMediaType(
            String mediaType) {

        String value = mediaType;

        if (value == null || value.isBlank()) {

            value = properties.getApi().getMediaType();
        }

        try {

            return MediaType.parseMediaType(value);

        } catch (IllegalArgumentException exception) {

            throw new AtlasValidationException(
                    "Invalid Atlas API media type");
        }
    }
}