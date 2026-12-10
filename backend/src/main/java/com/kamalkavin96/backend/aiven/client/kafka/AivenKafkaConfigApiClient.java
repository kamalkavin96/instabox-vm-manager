package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaConfigUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.*;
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
public class AivenKafkaConfigApiClient {

    private final RestClient restClient;

    public AivenKafkaConfigApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve current Kafka configuration.
     */
    public AivenKafkaConfigDto getConfiguration(
            String apiToken,
            String projectId,
            String serviceName) {

        var response = restClient.get()

                .uri(builder -> builder
                        .path(SERVICE_DETAILS)
                        .queryParam("include_secrets", false)
                        .build(projectId, serviceName))

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(AivenKafkaConfigApiResponse.class);

        return validateResponse(
                response,
                projectId,
                serviceName
        );
    }

    /**
     * Retrieve Kafka configuration schema.
     */
    public AivenKafkaConfigSchemaResponse getSchema(
            String apiToken,
            String projectId) {

        var response = restClient.get()

                .uri(
                        SERVICE_TYPE_DETAILS,
                        projectId,
                        "kafka"
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(AivenKafkaConfigSchemaResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.userConfigSchema() == null
                || !response.userConfigSchema().isObject()) {

            throw invalidResponse();
        }

        return response;
    }

    /**
     * Update Kafka service configuration.
     */
    public AivenKafkaConfigDto updateConfiguration(
            String apiToken,
            String projectId,
            String serviceName,
            AivenKafkaConfigUpdateRequest request) {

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

                .body(AivenKafkaConfigApiResponse.class);

        return validateResponse(
                response,
                projectId,
                serviceName
        );
    }

    private AivenKafkaConfigDto validateResponse(
            AivenKafkaConfigApiResponse response,
            String projectId,
            String serviceName) {

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        var service = response.service();

        if (service == null
                || !"kafka".equals(service.serviceType())
                || !serviceName.equals(service.serviceName())
                || service.userConfig() == null
                || !service.userConfig().isObject()) {

            throw invalidResponse();
        }

        if (service.project() != null
                && !projectId.equals(service.project())) {

            throw invalidResponse();
        }

        return service;
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_kafka_config_error",
                    "Aiven returned Kafka configuration errors"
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
                "Invalid Kafka configuration response"
        );
    }
}