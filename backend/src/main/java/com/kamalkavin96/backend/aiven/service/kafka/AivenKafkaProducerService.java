package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaClientFactory;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaPublishRequest;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaPublishResponse;

import com.kamalkavin96.backend.aiven.properties.AivenKafkaExplorerProperties;

import lombok.RequiredArgsConstructor;

import org.apache.kafka.clients.producer.ProducerRecord;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class AivenKafkaProducerService {

    private final AivenKafkaClientFactory clientFactory;

    private final AivenKafkaExplorerProperties properties;

    public AivenKafkaPublishResponse publish(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaPublishRequest request) {

        byte[] key = toBytes(request.key());

        byte[] value = toBytes(request.value());

        validateSize(request, key, value);

        var producer = clientFactory.createProducer(

                bootstrapServers,

                caCertificate,

                request.authentication());

        try {

            ProducerRecord<byte[], byte[]> record = new ProducerRecord<>(

                    request.topicName(),

                    request.partition(),

                    key,

                    value);

            if (request.headers() != null) {

                request.headers().forEach(
                        (name, headerValue) -> record.headers().add(
                                name,
                                toBytes(headerValue)));
            }

            var metadata = producer.send(record).get(

                    properties.getTimeoutMs(),

                    TimeUnit.MILLISECONDS);

            return new AivenKafkaPublishResponse(

                    metadata.topic(),

                    metadata.partition(),

                    metadata.offset(),

                    metadata.hasTimestamp()

                            ? Instant.ofEpochMilli(
                                    metadata.timestamp())

                            : null,

                    true);

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new ResponseStatusException(

                    HttpStatus.SERVICE_UNAVAILABLE,

                    "Kafka publishing was interrupted; delivery status is unknown");

        } catch (java.util.concurrent.TimeoutException exception) {

            throw new ResponseStatusException(

                    HttpStatus.GATEWAY_TIMEOUT,

                    "Kafka publishing timed out; delivery status is unknown");

        } catch (ExecutionException exception) {

            if (exception.getCause() instanceof org.apache.kafka.common.errors.TimeoutException) {

                throw new ResponseStatusException(

                        HttpStatus.GATEWAY_TIMEOUT,

                        "Kafka publishing timed out; delivery status is unknown");
            }

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Kafka publishing failed; verify delivery before retrying");

        } finally {

            producer.close(Duration.ZERO);
        }
    }

    private void validateSize(
            AivenKafkaPublishRequest request,
            byte[] key,
            byte[] value) {

        long total = size(key) + size(value);

        if (request.headers() != null) {

            for (var header : request.headers().entrySet()) {

                total += size(toBytes(header.getKey()));

                total += size(toBytes(header.getValue()));
            }
        }

        if (total > properties.getMaxMessageBytes()) {

            throw new ResponseStatusException(

                    HttpStatus.PAYLOAD_TOO_LARGE,

                    "Kafka message exceeds the configured size limit");
        }
    }

    private byte[] toBytes(String value) {

        return value == null

                ? null

                : value.getBytes(StandardCharsets.UTF_8);
    }

    private int size(byte[] value) {

        return value == null ? 0 : value.length;
    }
}