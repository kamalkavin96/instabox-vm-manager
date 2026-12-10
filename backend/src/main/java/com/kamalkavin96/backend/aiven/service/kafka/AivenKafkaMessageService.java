package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.*;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.*;

import com.kamalkavin96.backend.aiven.properties.AivenKafkaExplorerProperties;

import jakarta.annotation.PostConstruct;

import lombok.RequiredArgsConstructor;

import org.apache.kafka.common.KafkaException;
import org.apache.kafka.common.errors.AuthenticationException;
import org.apache.kafka.common.errors.AuthorizationException;
import org.apache.kafka.common.errors.TimeoutException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.concurrent.Semaphore;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class AivenKafkaMessageService {

    private final AivenKafkaConnectionService connectionService;

    private final AivenKafkaProducerService producerService;

    private final AivenKafkaConsumerService consumerService;

    private final AivenKafkaMetadataService metadataService;

    private final AivenKafkaExplorerProperties properties;

    private Semaphore operationLimiter;

    @PostConstruct
    void initialize() {

        operationLimiter = new Semaphore(

                properties.getMaxConcurrentOperations(),

                true);
    }

    public AivenKafkaPublishResponse publish(
            Long credentialId,
            Long serviceId,
            AivenKafkaPublishRequest request) {

        requireEnabled();

        if (!properties.isPublishingEnabled()) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Kafka message publishing is disabled");
        }

        validateTopic(request.topicName());

        return execute(

                credentialId,

                serviceId,

                request.authentication(),

                connection -> producerService.publish(

                        connection.bootstrapServers(),

                        connection.caCertificate(),

                        request));
    }

    public AivenKafkaBrowseResponse browse(
            Long credentialId,
            Long serviceId,
            AivenKafkaBrowseRequest request) {

        requireEnabled();

        validateTopic(request.topicName());

        return execute(

                credentialId,

                serviceId,

                request.authentication(),

                connection -> consumerService.browse(

                        connection.bootstrapServers(),

                        connection.caCertificate(),

                        request));
    }

    public List<AivenKafkaPartitionResponse> getPartitions(
            Long credentialId,
            Long serviceId,
            AivenKafkaPartitionRequest request) {

        requireEnabled();

        validateTopic(request.topicName());

        return execute(

                credentialId,

                serviceId,

                request.authentication(),

                connection -> metadataService.getPartitions(

                        connection.bootstrapServers(),

                        connection.caCertificate(),

                        request));
    }

    private <T> T execute(
            Long credentialId,
            Long serviceId,
            AivenKafkaAuthenticationRequest authentication,
            Function<ConnectionContext, T> operation) {

        if (!operationLimiter.tryAcquire()) {

            throw new ResponseStatusException(

                    HttpStatus.TOO_MANY_REQUESTS,

                    "Maximum concurrent Kafka explorer operations reached");
        }

        try {

            ConnectionContext connection = prepareConnection(

                    credentialId,

                    serviceId,

                    authentication);

            return operation.apply(connection);

        } catch (AuthenticationException exception) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Kafka authentication failed");

        } catch (AuthorizationException exception) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Kafka operation is not authorized");

        } catch (TimeoutException exception) {

            throw new ResponseStatusException(

                    HttpStatus.GATEWAY_TIMEOUT,

                    "Kafka operation timed out");

        } catch (KafkaException exception) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Kafka broker operation failed");

        } finally {

            operationLimiter.release();
        }
    }

    private ConnectionContext prepareConnection(
            Long credentialId,
            Long serviceId,
            AivenKafkaAuthenticationRequest authentication) {

        var connection = connectionService.getConnectionDetails(

                credentialId,

                serviceId);

        var endpoint = connection.endpoints()

                .stream()

                .filter(item ->

                authentication.securityProtocol()

                        .equals(item.securityProtocol()))

                .filter(item ->

                "primary".equals(item.usage()))

                .findFirst()

                .orElseThrow(() ->

                new ResponseStatusException(

                        HttpStatus.BAD_REQUEST,

                        "Requested Kafka authentication endpoint is unavailable"));

        String caCertificate = connectionService.getCaCertificate(

                credentialId,

                serviceId);

        return new ConnectionContext(

                endpoint.bootstrapServers(),

                caCertificate);
    }

    private void requireEnabled() {

        if (!properties.isEnabled()) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Kafka Message Explorer is disabled");
        }
    }

    private void validateTopic(String topicName) {

        if (topicName == null

                || !topicName.matches(
                        "[A-Za-z0-9._-]{1,249}")

                || ".".equals(topicName)

                || "..".equals(topicName)) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Invalid Kafka topic name");
        }

        if (topicName.startsWith("__")) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Internal Kafka topics are not supported by Message Explorer");
        }
    }

    private record ConnectionContext(

            String bootstrapServers,

            String caCertificate

    ) {

        @Override
        public String toString() {

            return "ConnectionContext[REDACTED]";
        }
    }
}