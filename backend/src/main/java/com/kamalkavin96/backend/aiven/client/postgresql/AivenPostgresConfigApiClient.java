package com.kamalkavin96.backend.aiven.client.postgresql;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenPostgresConfigApiClient {

    private final RestClient restClient;

    public AivenPostgresConfigApiClient(

            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve current PostgreSQL configuration.
     */
    public AivenPostgresConfigDto getConfiguration(

            String apiToken,
            String projectId,
            String serviceName) {

        var response = restClient.get()

                .uri(uriBuilder -> uriBuilder

                        .path(SERVICE_DETAILS)

                        .queryParam(
                                "include_secrets",
                                false
                        )

                        .build(
                                projectId,
                                serviceName
                        )
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(
                        AivenPostgresConfigApiResponse.class
                );

        return validateConfiguration(
                response,
                projectId,
                serviceName
        );
    }

    /**
     * Retrieve supported PostgreSQL configuration options.
     */
    public AivenPostgresConfigSchemaResponse getSchema(

            String apiToken,
            String projectId) {

        var response = restClient.get()

                .uri(
                        SERVICE_TYPE_DETAILS,
                        projectId,
                        "pg"
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(
                        AivenPostgresConfigSchemaResponse.class
                );

        if (response == null ||
                response.userConfigSchema() == null ||
                !response.userConfigSchema().isObject()) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    /**
     * Update PostgreSQL configuration.
     */
    public AivenPostgresConfigDto updateConfiguration(

            String apiToken,
            String projectId,
            String serviceName,
            AivenPostgresConfigUpdateRequest request) {

        var response = restClient.put()

                .uri(
                        SERVICE_DETAILS,
                        projectId,
                        serviceName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(
                        AivenPostgresConfigApiResponse.class
                );

        return validateConfiguration(
                response,
                projectId,
                serviceName
        );
    }

    private AivenPostgresConfigDto validateConfiguration(

            AivenPostgresConfigApiResponse response,

            String projectId,

            String serviceName) {

        if (response == null ||
                response.service() == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        AivenPostgresConfigDto service =
                response.service();

        if (!serviceName.equals(service.serviceName()) ||
                !"pg".equals(service.serviceType()) ||
                service.userConfig() == null ||
                !service.userConfig().isObject()) {

            throw invalidResponse();
        }

        if (service.project() != null &&
                !projectId.equals(service.project())) {

            throw invalidResponse();
        }

        return service;
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_configuration_error",
                    "Aiven returned configuration errors"
            );
        }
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

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid PostgreSQL configuration response"
        );
    }
}