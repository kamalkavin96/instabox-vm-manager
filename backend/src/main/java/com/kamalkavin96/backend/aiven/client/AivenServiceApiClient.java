package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenProviderServiceState;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenProviderServiceState.ServiceState;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse;

import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.function.Supplier;

@Slf4j
@Component
public class AivenServiceApiClient {

    private static final String AUTH_PREFIX = "aivenv1 ";

    private static final String SERVICE_LIST_URL = "/project/{projectId}/service";

    private static final String SERVICE_DETAILS_URL = "/project/{projectId}/service/{serviceName}";

    private final RestClient restClient;

    public AivenServiceApiClient(
            @Qualifier("aivenRestClient") RestClient restClient) {
        this.restClient = restClient;
    }

    // ==================================================
    // GET SERVICES BY PROJECT
    // ==================================================

    public AivenServiceListResponse getServicesByProjectId(
            String apiToken,
            String projectId,
            boolean includeSecrets) {
        return restClient
                .get()
                .uri(uriBuilder -> uriBuilder
                        .path(SERVICE_LIST_URL)
                        .queryParam("include_secrets", includeSecrets)
                        .build(projectId))
                .header(HttpHeaders.AUTHORIZATION, AUTH_PREFIX + apiToken)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(AivenServiceListResponse.class);
    }

    // ==================================================
    // GET LIVE SERVICE STATE
    // ==================================================

    public ServiceState getServicePowerState(
            String apiToken,
            String projectId,
            String serviceName) {
        return executePowerRequest(
                "GET_POWER_STATE",
                projectId,
                serviceName,
                () -> restClient
                        .get()
                        .uri(uriBuilder -> uriBuilder
                                .path(SERVICE_DETAILS_URL)
                                .queryParam("include_secrets", false)
                                .build(projectId, serviceName))
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                AUTH_PREFIX + apiToken)
                        .accept(MediaType.APPLICATION_JSON)
                        .retrieve()
                        .body(AivenProviderServiceState.class));
    }

    // ==================================================
    // POWER ON SERVICE
    // ==================================================

    public ServiceState powerOnService(
            String apiToken,
            String projectId,
            String serviceName) {
        return updateServicePowerState(
                apiToken,
                projectId,
                serviceName,
                true);
    }

    // ==================================================
    // POWER OFF SERVICE
    // ==================================================

    public ServiceState powerOffService(
            String apiToken,
            String projectId,
            String serviceName) {
        return updateServicePowerState(
                apiToken,
                projectId,
                serviceName,
                false);
    }

    // ==================================================
    // UPDATE SERVICE POWER STATE
    // ==================================================

    private ServiceState updateServicePowerState(
            String apiToken,
            String projectId,
            String serviceName,
            boolean powered) {
        String operation = powered ? "POWER_ON" : "POWER_OFF";

        return executePowerRequest(
                operation,
                projectId,
                serviceName,
                () -> restClient
                        .put()
                        .uri(uriBuilder -> {
                            uriBuilder.path(SERVICE_DETAILS_URL);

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
                                AUTH_PREFIX + apiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept(MediaType.APPLICATION_JSON)
                        .body(Map.of("powered", powered))
                        .retrieve()
                        .body(AivenProviderServiceState.class));
    }

    // ==================================================
    // RESPONSE VALIDATION AND ERROR HANDLING
    // ==================================================

    private ServiceState executePowerRequest(
            String operation,
            String projectId,
            String serviceName,
            Supplier<AivenProviderServiceState> request) {
        AivenProviderServiceState response;

        try {
            response = request.get();

        } catch (RestClientResponseException exception) {
            int status = exception.getStatusCode().value();

            log.warn(
                    "Aiven request rejected: operation={}, projectId={}, "
                            + "serviceName={}, status={}",
                    operation,
                    projectId,
                    serviceName,
                    status);

            throw mapProviderError(status, exception.getMessage());

        } catch (ResourceAccessException exception) {
            log.warn(
                    "Aiven connection failed: operation={}, projectId={}, "
                            + "serviceName={}, errorType={}",
                    operation,
                    projectId,
                    serviceName,
                    exception.getClass().getSimpleName());

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to connect to Aiven. Check the live service "
                            + "state before retrying the operation.");

        } catch (HttpMessageNotReadableException | RestClientException exception) {
            log.warn(
                    "Aiven response processing failed: operation={}, "
                            + "projectId={}, serviceName={}, errorType={}",
                    operation,
                    projectId,
                    serviceName,
                    exception.getClass().getSimpleName());

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to process the Aiven response. "
                            + "Check the live service state before retrying.");
        }

        if (response == null || response.service() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Aiven returned an empty service response");
        }

        ServiceState service = response.service();

        if (!serviceName.equals(service.serviceName())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Aiven returned an unexpected service");
        }

        if (!StringUtils.hasText(service.state())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Aiven returned an unknown service state");
        }

        return service;
    }

    // ==================================================
    // PROVIDER HTTP ERROR MAPPING
    // ==================================================

    private ResponseStatusException mapProviderError(int status, String errString) {
        return switch (status) {
            case 400, 422 -> new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Aiven rejected the service operation");

            case 401 -> new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The stored Aiven API token was rejected");

            case 403 -> new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "The Aiven account cannot perform this operation: "+ errString);

            case 404 -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Service not found in Aiven");

            case 409 -> new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven rejected the operation because of the "
                            + "current service state or protection settings");

            case 429 -> new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Aiven API rate limit exceeded");

            case 503 -> new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Aiven service is temporarily unavailable");

            case 504 -> new ResponseStatusException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Aiven request timed out. Check the service state "
                            + "before retrying.");

            default -> new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Aiven provider request failed");
        };
    }
}