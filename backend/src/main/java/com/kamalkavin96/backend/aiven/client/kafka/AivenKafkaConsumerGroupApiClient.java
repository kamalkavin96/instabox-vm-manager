package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.AUTH_PREFIX;

@Component
public class AivenKafkaConsumerGroupApiClient {

    private final RestClient restClient;

    private static final String TOPICS = "/project/{projectId}/service/{serviceName}/topic";

    private static final String TOPIC_DETAILS = TOPICS + "/{topicName}";

    public AivenKafkaConsumerGroupApiClient(
            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve available Kafka topics.
     */
    public List<String> getTopics(
            String apiToken,
            String projectId,
            String serviceName) {

        var response = restClient.get()
                .uri(TOPICS, projectId, serviceName)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(
                        AivenKafkaConsumerTopicResponse.TopicList.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.topics() == null) {
            throw invalidResponse();
        }

        Set<String> names = new HashSet<>();

        for (var topic : response.topics()) {

            if (topic == null
                    || topic.topicName() == null
                    || topic.topicName().isBlank()
                    || topic.topicName().length() > 249
                    || !names.add(topic.topicName())) {

                throw invalidResponse();
            }
        }

        return names.stream()
                .sorted()
                .toList();
    }

    /**
     * Retrieve topic partition consumer offsets.
     */
    public AivenKafkaConsumerTopicResponse.Topic getTopic(
            String apiToken,
            String projectId,
            String serviceName,
            String topicName) {

        var response = restClient.get()
                .uri(
                        TOPIC_DETAILS,
                        projectId,
                        serviceName,
                        topicName)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenKafkaConsumerTopicResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        var topic = response.topic();

        if (topic == null
                || !topicName.equals(topic.topicName())
                || topic.partitions() == null) {

            throw invalidResponse();
        }

        Set<Integer> partitions = new HashSet<>();

        for (var partition : topic.partitions()) {

            if (partition == null
                    || partition.partition() == null
                    || partition.partition() < 0
                    || !partitions.add(partition.partition())
                    || partition.consumerGroups() == null) {

                throw invalidResponse();
            }

            Set<String> groups = new HashSet<>();

            for (var group : partition.consumerGroups()) {

                if (group == null
                        || group.groupName() == null
                        || group.groupName().isBlank()
                        || group.groupName().length() > 512
                        || !groups.add(group.groupName())) {

                    throw invalidResponse();
                }
            }
        }

        return topic;
    }

    private void validateErrors(List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_kafka_consumer_error",
                    "Aiven returned Kafka consumer errors");
        }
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
                "Invalid Kafka consumer group response");
    }
}