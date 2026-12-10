package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.*;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenKafkaTopicApiClient {

    private final RestClient restClient;

    public AivenKafkaTopicApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve all Kafka topics.
     */
    public List<AivenKafkaTopicDto> getTopics(
            String apiToken,
            String projectId,
            String serviceName) {

        var response = restClient.get()

                .uri(
                        KAFKA_TOPICS,
                        projectId,
                        serviceName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(AivenKafkaTopicListResponse.class);

        if (response == null || response.topics() == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        Set<String> names = new HashSet<>();

        for (AivenKafkaTopicDto topic : response.topics()) {

            if (topic == null
                    || topic.topicName() == null
                    || topic.topicName().isBlank()
                    || !names.add(topic.topicName())) {

                throw invalidResponse();
            }
        }

        return response.topics();
    }

    /**
     * Retrieve individual Kafka topic details.
     */
    public AivenKafkaTopicDetailsDto getTopic(
            String apiToken,
            String projectId,
            String serviceName,
            String topicName) {

        var response = restClient.get()

                .uri(
                        KAFKA_TOPIC_DETAILS,
                        projectId,
                        serviceName,
                        topicName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(AivenKafkaTopicDetailsResponse.class);

        if (response == null || response.topic() == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (!topicName.equals(response.topic().topicName())) {

            throw invalidResponse();
        }

        return response.topic();
    }

    /**
     * Create a Kafka topic.
     */
    public AivenMessageResponse createTopic(
            String apiToken,
            String projectId,
            String serviceName,
            AivenKafkaTopicCreateRequest request) {

        var response = restClient.post()

                .uri(
                        KAFKA_TOPICS,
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

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    /**
     * Update a Kafka topic.
     */
    public AivenMessageResponse updateTopic(
            String apiToken,
            String projectId,
            String serviceName,
            String topicName,
            AivenKafkaTopicUpdateRequest request) {

        var response = restClient.put()

                .uri(
                        KAFKA_TOPIC_DETAILS,
                        projectId,
                        serviceName,
                        topicName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    /**
     * Delete a Kafka topic.
     */
    public AivenMessageResponse deleteTopic(
            String apiToken,
            String projectId,
            String serviceName,
            String topicName) {

        var response = restClient.delete()

                .uri(
                        KAFKA_TOPIC_DETAILS,
                        projectId,
                        serviceName,
                        topicName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    private AivenMessageResponse validateMessage(
            AivenMessageResponse response) {

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    private void validateErrors(List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_kafka_topic_error",
                    "Aiven returned Kafka topic errors"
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
                "Invalid Aiven Kafka topic response"
        );
    }
}