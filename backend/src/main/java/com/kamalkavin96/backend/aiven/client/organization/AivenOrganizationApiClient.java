package com.kamalkavin96.backend.aiven.client.organization;

import com.kamalkavin96.backend.aiven.dto.client.organization.request.AivenOrganizationCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.organization.request.AivenOrganizationUpdateRequest;

import com.kamalkavin96.backend.aiven.dto.client.organization.response.AivenOrganizationDto;
import com.kamalkavin96.backend.aiven.dto.client.organization.response.AivenOrganizationListResponse;

import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenOrganizationApiClient {

    private final RestClient restClient;

    public AivenOrganizationApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Fetch organizations accessible to the credential.
     */
    public AivenOrganizationListResponse getOrganizations(
            String apiToken) {

        AivenOrganizationListResponse response =
                restClient.get()
                        .uri(ORGANIZATIONS)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )
                        .retrieve()
                        .body(AivenOrganizationListResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        if (response.errors() != null &&
                !response.errors().isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_organization_error",
                    "Aiven organization listing failed"
            );
        }

        if (response.organizations() == null) {
            throw invalidResponse();
        }

        response.organizations()
                .forEach(this::validateOrganization);

        return response;
    }

    /**
     * Fetch organization details.
     */
    public AivenOrganizationDto getOrganization(
            String apiToken,
            String organizationId) {

        AivenOrganizationDto response =
                restClient.get()
                        .uri(
                                ORGANIZATION_DETAILS,
                                organizationId
                        )
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )
                        .retrieve()
                        .body(AivenOrganizationDto.class);

        return validateOrganization(response);
    }

    /**
     * Create an organization.
     */
    public AivenOrganizationDto createOrganization(
            String apiToken,
            AivenOrganizationCreateRequest request) {

        AivenOrganizationDto response =
                restClient.post()
                        .uri(ORGANIZATIONS)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(request)
                        .retrieve()
                        .body(AivenOrganizationDto.class);

        return validateOrganization(response);
    }

    /**
     * Update organization details.
     */
    public AivenOrganizationDto updateOrganization(
            String apiToken,
            String organizationId,
            AivenOrganizationUpdateRequest request) {

        AivenOrganizationDto response =
                restClient.patch()
                        .uri(
                                ORGANIZATION_DETAILS,
                                organizationId
                        )
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(request)
                        .retrieve()
                        .body(AivenOrganizationDto.class);

        return validateOrganization(response);
    }

    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(
                    400,
                    "missing_api_token",
                    "Aiven API token is required"
            );
        }

        return AUTH_PREFIX + apiToken;
    }

    private AivenOrganizationDto validateOrganization(
            AivenOrganizationDto organization) {

        if (organization == null ||
                organization.organizationId() == null ||
                organization.organizationId().isBlank() ||
                organization.organizationName() == null ||
                organization.organizationName().isBlank()) {

            throw invalidResponse();
        }

        return organization;
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid organization response from Aiven"
        );
    }
}