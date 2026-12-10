package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaConsumerGroupApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConsumerGroupResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConsumerTopicResponse;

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

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.locks.ReentrantLock;

@Service
@RequiredArgsConstructor
public class AivenKafkaConsumerGroupService {

    private final AivenKafkaConsumerGroupApiClient groupApiClient;

    private final AivenKafkaConsumerGroupPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    @Value("${aiven.kafka.consumer-groups.max-topics:50}")
    private int maxTopics;

    @Value("${aiven.kafka.consumer-groups.max-sync-seconds:120}")
    private long maxSyncSeconds;

    private final ReentrantLock syncLock =
            new ReentrantLock();

    /**
     * Retrieve local consumer groups.
     */
    public List<AivenKafkaConsumerGroupResponse> getGroups(
            Long serviceId,
            boolean includeMissing) {

        return persistenceService.findGroups(
                serviceId,
                includeMissing
        );
    }

    /**
     * Retrieve local consumer group details.
     */
    public AivenKafkaConsumerGroupResponse getGroup(
            Long serviceId,
            String groupName) {

        if (groupName == null
                || groupName.isBlank()
                || groupName.length() > 512
                || groupName.chars()
                .anyMatch(Character::isISOControl)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid consumer group name"
            );
        }

        return persistenceService.findGroup(
                serviceId,
                groupName
        );
    }

    /**
     * Discover and synchronize consumer groups.
     */
    public List<AivenKafkaConsumerGroupResponse> syncGroups(
            Long credentialId,
            Long serviceId) {

        if (!syncLock.tryLock()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Consumer group synchronization is already running"
            );
        }

        try {

            return executeSync(
                    credentialId,
                    serviceId
            );

        } finally {

            syncLock.unlock();
        }
    }

    private List<AivenKafkaConsumerGroupResponse> executeSync(
            Long credentialId,
            Long serviceId) {

        Instant startedAt = Instant.now();

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var topicNames = groupApiClient.getTopics(

                context.apiToken(),

                context.projectId(),

                context.serviceName()
        );

        if (topicNames.size() > maxTopics) {

            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Topic count exceeds consumer group synchronization limit"
            );
        }

        List<AivenKafkaConsumerTopicResponse.Topic> topics =
                new ArrayList<>();

        for (String topicName : topicNames) {

            validateSyncDuration(startedAt);

            var topic = groupApiClient.getTopic(

                    context.apiToken(),

                    context.projectId(),

                    context.serviceName(),

                    topicName
            );

            topics.add(topic);
        }

        validateSyncDuration(startedAt);

        try {

            return persistenceService.syncGroups(

                    credentialId,

                    context.credentialVersion(),

                    serviceId,

                    context.serviceVersion(),

                    startedAt,

                    topics
            );

        } catch (OptimisticLockingFailureException
                 | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Concurrent consumer group synchronization detected"
            );
        }
    }

    private void validateSyncDuration(Instant startedAt) {

        long elapsed = Duration.between(
                startedAt,
                Instant.now()
        ).toSeconds();

        if (elapsed >= maxSyncSeconds) {

            throw new ResponseStatusException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Consumer group synchronization exceeded its time limit"
            );
        }
    }

    private OperationContext prepareOperation(
            Long credentialId,
            Long serviceId) {

        var service =
                servicePersistenceService.findById(
                        serviceId
                );

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not Kafka"
            );
        }

        if (!servicePersistenceService.hasAccess(
                credentialId,
                serviceId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Synchronize service access before retrieving consumer groups"
            );
        }

        var credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        return new OperationContext(

                credentialService.getApiToken(credential),

                credential.getVersion(),

                service.getVersion(),

                service.getProject().getProjectId(),

                service.getServiceName()
        );
    }

    private record OperationContext(

            String apiToken,

            Long credentialVersion,

            Long serviceVersion,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}