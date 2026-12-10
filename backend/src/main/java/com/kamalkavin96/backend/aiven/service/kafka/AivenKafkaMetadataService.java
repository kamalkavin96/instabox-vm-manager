package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaClientFactory;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaPartitionRequest;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaPartitionResponse;

import com.kamalkavin96.backend.aiven.properties.AivenKafkaExplorerProperties;

import lombok.RequiredArgsConstructor;

import org.apache.kafka.clients.admin.OffsetSpec;
import org.apache.kafka.common.TopicPartition;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class AivenKafkaMetadataService {

    private final AivenKafkaClientFactory clientFactory;

    private final AivenKafkaExplorerProperties properties;

    public List<AivenKafkaPartitionResponse> getPartitions(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaPartitionRequest request) {

        var admin = clientFactory.createAdmin(

                bootstrapServers,

                caCertificate,

                request.authentication());

        try {

            var descriptions = admin.describeTopics(

                    List.of(request.topicName())

            ).allTopicNames().get(

                    properties.getTimeoutMs(),

                    TimeUnit.MILLISECONDS);

            var topic = descriptions.get(
                    request.topicName());

            Map<TopicPartition, OffsetSpec> earliest = new HashMap<>();

            Map<TopicPartition, OffsetSpec> latest = new HashMap<>();

            for (var partition : topic.partitions()) {

                TopicPartition topicPartition = new TopicPartition(

                        request.topicName(),

                        partition.partition());

                earliest.put(
                        topicPartition,
                        OffsetSpec.earliest());

                latest.put(
                        topicPartition,
                        OffsetSpec.latest());
            }

            var beginningOffsets = admin.listOffsets(

                    earliest

            ).all().get(

                    properties.getTimeoutMs(),

                    TimeUnit.MILLISECONDS);

            var endOffsets = admin.listOffsets(

                    latest

            ).all().get(

                    properties.getTimeoutMs(),

                    TimeUnit.MILLISECONDS);

            return topic.partitions()

                    .stream()

                    .map(partition -> {

                        TopicPartition topicPartition = new TopicPartition(

                                request.topicName(),

                                partition.partition());

                        long beginning = beginningOffsets
                                .get(topicPartition)
                                .offset();

                        long end = endOffsets
                                .get(topicPartition)
                                .offset();

                        return new AivenKafkaPartitionResponse(

                                request.topicName(),

                                partition.partition(),

                                partition.leader() == null

                                        ? -1

                                        : partition.leader().id(),

                                partition.replicas().size(),

                                partition.isr().size(),

                                beginning,

                                end,

                                Math.max(0, end - beginning));
                    })

                    .toList();

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new ResponseStatusException(

                    HttpStatus.SERVICE_UNAVAILABLE,

                    "Kafka metadata operation interrupted");

        } catch (java.util.concurrent.TimeoutException exception) {

            throw new ResponseStatusException(

                    HttpStatus.GATEWAY_TIMEOUT,

                    "Kafka metadata operation timed out");

        } catch (ExecutionException exception) {

            if (exception.getCause() instanceof org.apache.kafka.common.errors.TimeoutException) {

                throw new ResponseStatusException(

                        HttpStatus.GATEWAY_TIMEOUT,

                        "Kafka metadata operation timed out");
            }

            if (exception.getCause() instanceof org.apache.kafka.common.errors.AuthorizationException) {

                throw new ResponseStatusException(

                        HttpStatus.FORBIDDEN,

                        "Kafka metadata access denied");
            }

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Unable to retrieve Kafka partition metadata");

        } finally {

            admin.close(Duration.ZERO);
        }
    }
}