package com.kamalkavin96.backend.aiven.client.service;

import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServicePowerRequest;

import com.kamalkavin96.backend.aiven.dto.client.service.response.AivenServiceDto;
import com.kamalkavin96.backend.aiven.dto.client.service.response.AivenServiceResponse;
import com.kamalkavin96.backend.aiven.dto.client.service.response.AivenServiceListResponse;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Objects;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenServiceApiClient {

    private final RestClient restClient;

    public AivenServiceApiClient(
            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * List all services under a project.
     */
    public List<AivenServiceDto> getServices(
            String apiToken,
            String projectId) {

        AivenServiceListResponse response = restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path(SERVICES)
                        .queryParam("include_secrets", false)
                        .build(projectId))
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenServiceListResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.services() == null) {
            throw invalidResponse();
        }

        response.services().forEach(service -> validateService(service, projectId, null));

        return response.services();
    }

    /**
     * Retrieve individual service details.
     */
    public AivenServiceDto getService(
            String apiToken,
            String projectId,
            String serviceName) {

        AivenServiceResponse response = restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path(SERVICE_DETAILS)
                        .queryParam("include_secrets", false)
                        .build(projectId, serviceName))
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenServiceResponse.class);

        return validateResponse(
                response,
                projectId,
                serviceName);
    }

    /**
     * Create a new service.
     */
    public AivenServiceDto createService(
            String apiToken,
            String projectId,
            AivenServiceCreateRequest request) {

        AivenServiceResponse response = restClient.post()
                .uri(SERVICES, projectId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenServiceResponse.class);

        return validateResponse(
                response,
                projectId,
                request.serviceName());
    }

    /**
     * Update service configuration.
     */
    public AivenServiceDto updateService(
            String apiToken,
            String projectId,
            String serviceName,
            AivenServiceUpdateRequest request) {

        if (request == null || request.isEmpty()) {

            throw new AivenApiException(
                    400,
                    "empty_service_update",
                    "At least one service field must be supplied");
        }

        AivenServiceResponse response = restClient.put()
                .uri(
                        SERVICE_DETAILS,
                        projectId,
                        serviceName)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenServiceResponse.class);

        return validateResponse(
                response,
                projectId,
                serviceName);
    }

    /**
     * Power on a service.
     */
    public AivenServiceDto powerOnService(
            String apiToken,
            String projectId,
            String serviceName) {

        return updatePowerState(
                apiToken,
                projectId,
                serviceName,
                true);
    }

    /**
     * Power off a service.
     */
    public AivenServiceDto powerOffService(
            String apiToken,
            String projectId,
            String serviceName) {

        return updatePowerState(
                apiToken,
                projectId,
                serviceName,
                false);
    }

    /**
     * Update the service power state.
     */
    private AivenServiceDto updatePowerState(
            String apiToken,
            String projectId,
            String serviceName,
            boolean powered) {

        AivenServiceResponse response = restClient.put()
                .uri(uriBuilder -> {

                    uriBuilder.path(SERVICE_DETAILS);

                    if (!powered) {

                        uriBuilder.queryParam(
                                "allow_unclean_poweroff",
                                false);
                    }

                    return uriBuilder.build(
                            projectId,
                            serviceName);
                })
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(new AivenServicePowerRequest(powered))
                .retrieve()
                .body(AivenServiceResponse.class);

        return validateResponse(
                response,
                projectId,
                serviceName);
    }

    /**
     * Delete a service.
     */
    public AivenMessageResponse deleteService(
            String apiToken,
            String projectId,
            String serviceName) {

        AivenMessageResponse response = restClient.delete()
                .uri(
                        SERVICE_DETAILS,
                        projectId,
                        serviceName)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenMessageResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(
                    400,
                    "missing_api_token",
                    "Aiven API token is required");
        }

        return AUTH_PREFIX + apiToken;
    }

    private AivenServiceDto validateResponse(
            AivenServiceResponse response,
            String projectId,
            String serviceName) {

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateService(
                response.service(),
                projectId,
                serviceName);

        return response.service();
    }

    private void validateService(
            AivenServiceDto service,
            String projectId,
            String serviceName) {

        if (service == null ||
                service.serviceName() == null ||
                service.serviceName().isBlank() ||
                service.serviceType() == null ||
                service.serviceType().isBlank()) {

            throw invalidResponse();
        }

        if (serviceName != null &&
                !Objects.equals(
                        serviceName,
                        service.serviceName())) {

            throw invalidResponse();
        }

        if (service.project() != null &&
                !Objects.equals(
                        projectId,
                        service.project())) {

            throw invalidResponse();
        }
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_service_error",
                    "Aiven service operation failed");
        }
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid service response from Aiven");
    }
}