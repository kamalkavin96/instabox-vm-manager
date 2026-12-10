package com.kamalkavin96.backend.aiven.client.postgresql;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.AivenPostgresMetricsRequest;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresMetricsApiResponse;

import com.kamalkavin96.backend.aiven.enums.AivenMetricsPeriod;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenPostgresMetricsApiClient {

    private final RestClient restClient;

    public AivenPostgresMetricsApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve PostgreSQL service metrics.
     */
    public JsonNode getMetrics(

            String apiToken,

            String projectId,

            String serviceName,

            AivenMetricsPeriod period) {

        AivenPostgresMetricsRequest request = new AivenPostgresMetricsRequest(period);

        AivenPostgresMetricsApiResponse response = restClient.post()

                .uri(
                        SERVICE_METRICS,
                        projectId,
                        serviceName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .contentType(
                        MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(
                        AivenPostgresMetricsApiResponse.class);

        return validateResponse(response);
    }

    private JsonNode validateResponse(
            AivenPostgresMetricsApiResponse response) {

        if (response == null) {

            throw invalidResponse();
        }

        if (response.errors() != null &&
                !response.errors().isEmpty()) {

            throw new AivenApiException(

                    502,

                    "aiven_metrics_error",

                    "Aiven returned service metrics errors");
        }

        if (response.metrics() == null ||
                !response.metrics().isObject()) {

            throw invalidResponse();
        }

        return response.metrics();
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

    private AivenApiException invalidResponse() {

        return new AivenApiException(

                502,

                "invalid_aiven_response",

                "Invalid PostgreSQL metrics response");
    }
}