package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaMetricsRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaMetricsApiResponse;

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
public class AivenKafkaMetricsApiClient {

    private final RestClient restClient;

    public AivenKafkaMetricsApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve Kafka service or topic monitoring metrics.
     */
    public JsonNode getMetrics(

            String apiToken,

            String projectId,

            String serviceName,

            AivenMetricsPeriod period,

            String topicName) {

        AivenKafkaMetricsRequest request = new AivenKafkaMetricsRequest(

                period,

                topicName);

        AivenKafkaMetricsApiResponse response = restClient.post()

                .uri(

                        SERVICE_METRICS,

                        projectId,

                        serviceName)

                .header(

                        HttpHeaders.AUTHORIZATION,

                        authorization(apiToken))

                .contentType(
                        MediaType.APPLICATION_JSON)

                .accept(
                        MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(
                        AivenKafkaMetricsApiResponse.class);

        return validateResponse(response);
    }

    /**
     * Validate the provider response.
     */
    private JsonNode validateResponse(
            AivenKafkaMetricsApiResponse response) {

        if (response == null) {

            throw invalidResponse();
        }

        if (response.errors() != null
                && !response.errors().isEmpty()) {

            throw new AivenApiException(

                    502,

                    "aiven_metrics_error",

                    "Aiven returned Kafka metrics errors");
        }

        if (response.metrics() == null
                || !response.metrics().isObject()) {

            throw invalidResponse();
        }

        return response.metrics();
    }

    /**
     * Prepare the Aiven authorization header.
     */
    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(

                    400,

                    "missing_api_token",

                    "Aiven API token is required");
        }

        return AUTH_PREFIX + apiToken;
    }

    /**
     * Create an invalid provider response exception.
     */
    private AivenApiException invalidResponse() {

        return new AivenApiException(

                502,

                "invalid_aiven_response",

                "Invalid Kafka metrics response");
    }
}