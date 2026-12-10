package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaClientFactory;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaBrowseRequest;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.*;

import com.kamalkavin96.backend.aiven.properties.AivenKafkaExplorerProperties;

import lombok.RequiredArgsConstructor;

import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.common.TopicPartition;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class AivenKafkaConsumerService {

    private final AivenKafkaClientFactory clientFactory;

    private final AivenKafkaExplorerProperties properties;

    public AivenKafkaBrowseResponse browse(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaBrowseRequest request) {

        int limit = request.limit() == null

                ? properties.getMaxMessages()

                : request.limit();

        if (limit > properties.getMaxMessages()) {

            throw badRequest(
                    "Requested message limit exceeds configured maximum");
        }

        TopicPartition partition = new TopicPartition(

                request.topicName(),

                request.partition());

        Duration timeout = Duration.ofMillis(properties.getTimeoutMs());

        var consumer = clientFactory.createConsumer(

                bootstrapServers,

                caCertificate,

                request.authentication(),

                limit);

        try {

            consumer.assign(List.of(partition));

            long beginningOffset = consumer.beginningOffsets(

                    List.of(partition),

                    timeout

            ).get(partition);

            long endOffset = consumer.endOffsets(

                    List.of(partition),

                    timeout

            ).get(partition);

            long startOffset = resolveOffset(

                    request,

                    beginningOffset,

                    endOffset,

                    limit);

            consumer.seek(partition, startOffset);

            List<AivenKafkaMessageResponse> messages = new ArrayList<>();

            long nextOffset = startOffset;

            long totalBytes = 0;

            long deadline = System.nanoTime()

                    + TimeUnit.MILLISECONDS.toNanos(
                            properties.getTimeoutMs());

            boolean responseLimitReached = false;

            while (messages.size() < limit

                    && nextOffset < endOffset

                    && System.nanoTime() < deadline

                    && !responseLimitReached) {

                long remainingNanos = deadline - System.nanoTime();

                if (remainingNanos <= 0) {

                    break;
                }

                var records = consumer.poll(

                        Duration.ofNanos(

                                Math.min(

                                        remainingNanos,

                                        TimeUnit.MILLISECONDS.toNanos(500))));

                for (var record : records.records(partition)) {

                    if (record.offset() >= endOffset

                            || messages.size() >= limit) {

                        break;
                    }

                    long recordBytes = recordSize(record);

                    if (recordBytes > properties.getMaxMessageBytes()) {

                        throw new ResponseStatusException(

                                HttpStatus.PAYLOAD_TOO_LARGE,

                                "Kafka record exceeds the explorer size limit");
                    }

                    if (totalBytes + recordBytes > properties.getMaxMessageBytes()) {

                        responseLimitReached = true;

                        break;
                    }

                    messages.add(mapRecord(record));

                    totalBytes += recordBytes;

                    nextOffset = record.offset() + 1;
                }

                if (records.isEmpty()) {

                    long remaining = deadline - System.nanoTime();

                    if (remaining <= 0) {

                        break;
                    }

                    nextOffset = Math.min(

                            endOffset,

                            Math.max(

                                    nextOffset,

                                    consumer.position(
                                            partition,
                                            Duration.ofNanos(remaining))));
                }
            }

            return new AivenKafkaBrowseResponse(

                    request.topicName(),

                    request.partition(),

                    beginningOffset,

                    endOffset,

                    startOffset,

                    nextOffset,

                    messages.size(),

                    nextOffset < endOffset,

                    List.copyOf(messages),

                    Instant.now());

        } finally {

            consumer.close(Duration.ZERO);
        }
    }

    private long resolveOffset(
            AivenKafkaBrowseRequest request,
            long beginningOffset,
            long endOffset,
            int limit) {

        return switch (request.offsetMode()) {

            case EARLIEST -> beginningOffset;

            case LATEST -> Math.max(

                    beginningOffset,

                    endOffset - limit);

            case OFFSET -> {

                if (request.offset() == null) {

                    throw badRequest(
                            "Offset is required for OFFSET mode");
                }

                if (request.offset() < beginningOffset

                        || request.offset() > endOffset) {

                    throw badRequest(
                            "Offset is outside the available range");
                }

                yield request.offset();
            }
        };
    }

    private long recordSize(
            ConsumerRecord<byte[], byte[]> record) {

        long total =

                Math.max(0, record.serializedKeySize())

                        + (long) Math.max(
                                0,
                                record.serializedValueSize());

        for (var header : record.headers()) {

            total += header.key()
                    .getBytes(StandardCharsets.UTF_8).length;

            if (header.value() != null) {

                total += header.value().length;
            }
        }

        return total;
    }

    private AivenKafkaMessageResponse mapRecord(
            ConsumerRecord<byte[], byte[]> record) {

        List<AivenKafkaMessageResponse.MessageHeader> headers = new ArrayList<>();

        record.headers().forEach(header ->

        headers.add(

                new AivenKafkaMessageResponse.MessageHeader(

                        header.key(),

                        header.value() == null

                                ? null

                                : Base64.getEncoder()
                                        .encodeToString(
                                                header.value()))));

        return new AivenKafkaMessageResponse(

                record.topic(),

                record.partition(),

                record.offset(),

                record.timestamp() < 0

                        ? null

                        : Instant.ofEpochMilli(
                                record.timestamp()),

                toText(record.key()),

                toText(record.value()),

                List.copyOf(headers),

                record.serializedKeySize(),

                record.serializedValueSize());
    }

    private String toText(byte[] value) {

        return value == null

                ? null

                : new String(
                        value,
                        StandardCharsets.UTF_8);
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(

                HttpStatus.BAD_REQUEST,

                message);
    }
}