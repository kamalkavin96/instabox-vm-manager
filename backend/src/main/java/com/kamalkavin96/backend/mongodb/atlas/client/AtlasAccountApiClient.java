package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasPaginatedResponse;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasAuthenticationException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class AtlasAccountApiClient {

    private static final String ORGANIZATIONS_PATH = "/orgs";

    private static final String ORGANIZATIONS_MEDIA_TYPE = "application/vnd.atlas.2023-01-01+json";

    private static final ParameterizedTypeReference<AtlasPaginatedResponse<AtlasOrganizationResponse>> ORGANIZATIONS_RESPONSE_TYPE =

            new ParameterizedTypeReference<>() {
            };

    private final AtlasApiClient apiClient;

    private final AtlasPaginationClient paginationClient;

    // ==================================================
    // VALIDATE ACCOUNT CREDENTIALS
    // ==================================================

    public void validateCredentials(
            AtlasCredentials credentials) {

        requireCredentials(credentials);

        try {

            AtlasPaginatedResponse<AtlasOrganizationResponse> response = apiClient.get(

                    credentials,

                    ORGANIZATIONS_PATH,

                    Map.of(),

                    Map.of(
                            "pageNum", 1,
                            "itemsPerPage", 1,
                            "includeCount", false),

                    ORGANIZATIONS_MEDIA_TYPE,

                    ORGANIZATIONS_RESPONSE_TYPE);

            validateResponse(response);

            log.debug(

                    "Atlas account credentials validated: accountId={}, authType={}",

                    credentials.getAccountId(),

                    credentials.getAuthType());

        } catch (AtlasApiException exception) {

            throw translateAuthenticationError(
                    exception);
        }
    }

    // ==================================================
    // GET ALL ACCESSIBLE ORGANIZATIONS
    // ==================================================

    public List<AtlasOrganizationResponse> getOrganizations(
            AtlasCredentials credentials) {

        requireCredentials(credentials);

        try {

            List<AtlasOrganizationResponse> organizations = paginationClient.fetchAll(

                    credentials,

                    ORGANIZATIONS_PATH,

                    Map.of(),

                    Map.of(),

                    ORGANIZATIONS_MEDIA_TYPE,

                    ORGANIZATIONS_RESPONSE_TYPE,

                    AtlasOrganizationResponse::id);

            organizations.forEach(
                    this::validateOrganization);

            log.debug(

                    "Atlas organizations retrieved: accountId={}, count={}",

                    credentials.getAccountId(),

                    organizations.size());

            return organizations;

        } catch (AtlasApiException exception) {

            throw translateAuthenticationError(
                    exception);
        }
    }

    // ==================================================
    // VALIDATE AND FETCH ORGANIZATIONS
    // ==================================================

    public List<AtlasOrganizationResponse> validateAndFetchOrganizations(
            AtlasCredentials credentials) {

        // Successfully retrieving organizations
        // also validates credentials and API access.

        return getOrganizations(credentials);
    }

    // ==================================================
    // VALIDATE PAGINATED RESPONSE
    // ==================================================

    private void validateResponse(

            AtlasPaginatedResponse<AtlasOrganizationResponse> response) {

        if (response == null

                || response.results() == null) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an invalid organization response");
        }

        response.results().forEach(
                this::validateOrganization);
    }

    // ==================================================
    // VALIDATE ORGANIZATION
    // ==================================================

    private void validateOrganization(
            AtlasOrganizationResponse organization) {

        if (organization == null

                || organization.id() == null

                || organization.id().isBlank()

                || organization.name() == null

                || organization.name().isBlank()) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned invalid organization information");
        }
    }

    // ==================================================
    // VALIDATE CREDENTIAL INPUT
    // ==================================================

    private void requireCredentials(
            AtlasCredentials credentials) {

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }
    }

    // ==================================================
    // TRANSLATE AUTHENTICATION ERRORS
    // ==================================================

    private RuntimeException translateAuthenticationError(
            AtlasApiException exception) {

        if (exception.getUpstreamStatus() == 401) {

            return new AtlasAuthenticationException(
                    "MongoDB Atlas authentication failed. Verify the supplied credentials.");
        }

        if (exception.getUpstreamStatus() == 403) {

            return new AtlasApiException(

                    403,

                    "MongoDB Atlas access denied. Verify API permissions and the API access list.");
        }

        return exception;
    }
}