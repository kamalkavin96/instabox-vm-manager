package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaTopicApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaTopicResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.common.AivenKafkaTopicConfig;
import com.kamalkavin96.backend.aiven.dto.client.kafka.request.*;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaTopicDetailsDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AivenKafkaTopicService {

    private final AivenKafkaTopicApiClient topicApiClient;

    private final AivenKafkaTopicPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    @Value("${aiven.kafka.topics.mutations-enabled:false}")
    private boolean mutationsEnabled;

    private static final Set<String> PROTECTED_TOPICS =
            Set.of("_schemas");

    /**
     * Retrieve local topic inventory.
     */
    public List<AivenKafkaTopicResponse> getTopics(
            Long serviceId,
            boolean includeMissing) {

        return persistenceService.findTopics(
                serviceId,
                includeMissing
        );
    }

    /**
     * Synchronize topics from Aiven.
     */
    public List<AivenKafkaTopicResponse> syncTopics(
            Long credentialId,
            Long serviceId) {

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var topics = topicApiClient.getTopics(
                context.apiToken(),
                context.projectId(),
                context.serviceName()
        );

        try {

            return persistenceService.syncTopics(
                    credentialId,
                    context.credentialVersion(),
                    serviceId,
                    topics
            );

        } catch (OptimisticLockingFailureException
                 | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Concurrent topic synchronization detected"
            );
        }
    }

    /**
     * Retrieve live topic details.
     */
    public AivenKafkaTopicDetailsDto getTopic(
            Long credentialId,
            Long serviceId,
            String topicName) {

        validateTopicName(topicName);

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        return topicApiClient.getTopic(
                context.apiToken(),
                context.projectId(),
                context.serviceName(),
                topicName
        );
    }

    /**
     * Create a Kafka topic.
     */
    public AivenMessageResponse createTopic(
            Long credentialId,
            Long serviceId,
            AivenKafkaTopicCreateRequest request) {

        requireMutationsEnabled();

        validateMutableTopic(request.topicName());

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        validateReplication(
                request.replication(),
                context.nodeCount()
        );

        validateConfig(
                request.config(),
                request.replication()
        );

        return topicApiClient.createTopic(
                context.apiToken(),
                context.projectId(),
                context.serviceName(),
                request
        );
    }

    /**
     * Update a Kafka topic.
     */
    public AivenMessageResponse updateTopic(
            Long credentialId,
            Long serviceId,
            String topicName,
            AivenKafkaTopicUpdateRequest request,
            String confirmation) {

        requireMutationsEnabled();

        validateMutableTopic(topicName);

        requireConfirmation(topicName, confirmation);

        if (request == null || request.isEmpty()) {

            throw badRequest(
                    "Topic update request cannot be empty"
            );
        }

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        AivenKafkaTopicDetailsDto current =
                topicApiClient.getTopic(
                        context.apiToken(),
                        context.projectId(),
                        context.serviceName(),
                        topicName
                );

        if (request.partitions() != null) {

            if (current.partitionCount() == null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Current partition count is unavailable"
                );
            }

            if (request.partitions() < current.partitionCount()) {

                throw badRequest(
                        "Kafka partition count cannot be decreased"
                );
            }
        }

        if (request.replication() != null) {

            validateReplication(
                    request.replication(),
                    context.nodeCount()
            );
        }

        Integer effectiveReplication =
                request.replication() != null

                        ? request.replication()

                        : current.replication();

        Integer effectiveMinIsr =
                request.config() != null
                        && request.config().minInsyncReplicas() != null

                        ? request.config().minInsyncReplicas()

                        : current.minInsyncReplicas();

        validateConfig(
                request.config(),
                effectiveReplication
        );

        if (effectiveReplication != null
                && effectiveMinIsr != null
                && effectiveMinIsr > effectiveReplication) {

            throw badRequest(
                    "Minimum ISR cannot exceed replication factor"
            );
        }

        return topicApiClient.updateTopic(
                context.apiToken(),
                context.projectId(),
                context.serviceName(),
                topicName,
                request
        );
    }

    /**
     * Delete a Kafka topic.
     */
    public AivenMessageResponse deleteTopic(
            Long credentialId,
            Long serviceId,
            String topicName,
            String confirmation) {

        requireMutationsEnabled();

        validateMutableTopic(topicName);

        requireConfirmation(topicName, confirmation);

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        return topicApiClient.deleteTopic(
                context.apiToken(),
                context.projectId(),
                context.serviceName(),
                topicName
        );
    }

    private OperationContext prepareOperation(
            Long credentialId,
            Long serviceId) {

        AivenServiceEntity service =
                servicePersistenceService.findById(serviceId);

        if (!"kafka".equals(service.getServiceType())) {

            throw badRequest(
                    "The selected service is not Kafka"
            );
        }

        var credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        String apiToken =
                credentialService.getApiToken(credential);

        return new OperationContext(

                apiToken,

                credential.getVersion(),

                service.getProject().getProjectId(),

                service.getServiceName(),

                service.getNodeCount()
        );
    }

    private void validateTopicName(String topicName) {

        if (topicName == null
                || topicName.isBlank()
                || topicName.length() > 249
                || !topicName.matches("[A-Za-z0-9._-]+")
                || ".".equals(topicName)
                || "..".equals(topicName)) {

            throw badRequest("Invalid Kafka topic name");
        }
    }

    private void validateMutableTopic(String topicName) {

        validateTopicName(topicName);

        if (topicName.startsWith("__")
                || PROTECTED_TOPICS.contains(topicName)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Protected Kafka topic cannot be modified"
            );
        }
    }

    private void validateReplication(
            Integer replication,
            Integer nodeCount) {

        if (replication == null || replication < 1) {

            throw badRequest(
                    "Replication factor must be positive"
            );
        }

        if (nodeCount != null
                && nodeCount > 0
                && replication > nodeCount) {

            throw badRequest(
                    "Replication factor exceeds locally known node count"
            );
        }
    }

    private void validateConfig(
            AivenKafkaTopicConfig config,
            Integer replication) {

        if (config == null) {

            return;
        }

        if (config.minInsyncReplicas() != null
                && replication != null
                && config.minInsyncReplicas() > replication) {

            throw badRequest(
                    "Minimum ISR cannot exceed replication factor"
            );
        }
    }

    private void requireConfirmation(
            String topicName,
            String confirmation) {

        if (!topicName.equals(confirmation)) {

            throw badRequest(
                    "Confirmation must match the topic name"
            );
        }
    }

    private void requireMutationsEnabled() {

        if (!mutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Kafka topic mutations are disabled"
            );
        }
    }

    private ResponseStatusException badRequest(String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }

    private record OperationContext(

            String apiToken,

            Long credentialVersion,

            String projectId,

            String serviceName,

            Integer nodeCount

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}