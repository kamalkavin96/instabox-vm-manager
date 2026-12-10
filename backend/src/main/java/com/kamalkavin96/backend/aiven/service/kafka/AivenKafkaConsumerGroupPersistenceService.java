package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConsumerGroupResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConsumerTopicResponse;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConsumerGroupEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.repository.kafka.AivenKafkaConsumerGroupRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceRepository;
import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AivenKafkaConsumerGroupPersistenceService {

    private final AivenKafkaConsumerGroupRepository groupRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    /**
     * Retrieve locally synchronized groups.
     */
    @Transactional(readOnly = true)
    public List<AivenKafkaConsumerGroupResponse> findGroups(
            Long serviceId,
            boolean includeMissing) {

        requireKafkaService(serviceId);

        var entities = includeMissing

                ? groupRepository.findByService_Id(serviceId)

                : groupRepository.findByService_IdAndPresentTrue(
                        serviceId);

        return aggregateGroups(entities);
    }

    /**
     * Retrieve an individual consumer group.
     */
    @Transactional(readOnly = true)
    public AivenKafkaConsumerGroupResponse findGroup(
            Long serviceId,
            String groupName) {

        requireKafkaService(serviceId);

        var entities = groupRepository
                .findByService_IdAndGroupNameAndPresentTrue(
                        serviceId,
                        groupName);

        if (entities.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Consumer group not found in local inventory");
        }

        return AivenKafkaConsumerGroupResponse.from(entities);
    }

    /**
     * Synchronize consumer group offsets.
     */
    @Transactional
    public List<AivenKafkaConsumerGroupResponse> syncGroups(
            Long credentialId,
            Long expectedVersion,
            Long serviceId,
            Long expectedServiceVersion,
            Instant observationStartedAt,
            List<AivenKafkaConsumerTopicResponse.Topic> topics) {

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requireKafkaService(serviceId);

        if (!Objects.equals(
                service.getVersion(),
                expectedServiceVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Kafka service changed during synchronization");
        }

        if (topics == null || observationStartedAt == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid consumer group snapshot");
        }

        Instant now = Instant.now();

        var existing = groupRepository.findByService_Id(serviceId);

        Map<OffsetKey, AivenKafkaConsumerGroupEntity> existingMap = new HashMap<>();

        for (var entity : existing) {

            if (entity.getSyncedAt() != null
                    && entity.getSyncedAt()
                            .isAfter(observationStartedAt)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A newer consumer group synchronization exists");
            }

            existingMap.put(

                    new OffsetKey(
                            entity.getGroupName(),
                            entity.getTopicName(),
                            entity.getPartitionNumber()),

                    entity);
        }

        Set<OffsetKey> observedKeys = new HashSet<>();

        List<AivenKafkaConsumerGroupEntity> active = new ArrayList<>();

        for (var topic : topics) {

            for (var partition : topic.partitions()) {

                for (var group : partition.consumerGroups()) {

                    OffsetKey key = new OffsetKey(

                            group.groupName(),

                            topic.topicName(),

                            partition.partition());

                    if (!observedKeys.add(key)) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_GATEWAY,
                                "Duplicate consumer offset detected");
                    }

                    var entity = existingMap.getOrDefault(

                            key,

                            new AivenKafkaConsumerGroupEntity());

                    entity.setService(service);

                    entity.setGroupName(group.groupName());

                    entity.setTopicName(topic.topicName());

                    entity.setPartitionNumber(
                            partition.partition());

                    entity.setCommittedOffset(group.offset());

                    entity.setEarliestOffset(
                            partition.earliestOffset());

                    entity.setLatestOffset(
                            partition.latestOffset());

                    entity.setConsumerLag(
                            calculateLag(
                                    partition.earliestOffset(),
                                    partition.latestOffset(),
                                    group.offset()));

                    entity.setPresent(true);

                    entity.setLastSeenAt(now);

                    entity.setSyncedAt(now);

                    active.add(entity);
                }
            }
        }

        // Missing means not observed in this snapshot,
        // not necessarily deleted from Kafka.
        for (var entity : existing) {

            OffsetKey key = new OffsetKey(

                    entity.getGroupName(),

                    entity.getTopicName(),

                    entity.getPartitionNumber());

            if (!observedKeys.contains(key)) {

                entity.setPresent(false);

                entity.setSyncedAt(now);
            }
        }

        var saved = groupRepository.saveAllAndFlush(active);

        return aggregateGroups(saved);
    }

    private Long calculateLag(
            Long earliestOffset,
            Long latestOffset,
            Long committedOffset) {

        if (latestOffset == null
                || committedOffset == null
                || latestOffset < 0
                || committedOffset < 0
                || committedOffset > latestOffset) {

            return null;
        }

        if (earliestOffset != null
                && earliestOffset >= 0
                && committedOffset < earliestOffset) {

            return null;
        }

        return latestOffset - committedOffset;
    }

    private List<AivenKafkaConsumerGroupResponse> aggregateGroups(
            List<AivenKafkaConsumerGroupEntity> entities) {

        return entities.stream()

                .collect(Collectors.groupingBy(
                        AivenKafkaConsumerGroupEntity::getGroupName))

                .values()

                .stream()

                .map(AivenKafkaConsumerGroupResponse::from)

                .sorted(
                        Comparator.comparing(
                                AivenKafkaConsumerGroupResponse::groupName))

                .toList();
    }

    private AivenServiceEntity requireKafkaService(
            Long serviceId) {

        var service = serviceRepository.findById(serviceId)

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aiven service not found"));

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not Kafka");
        }

        return service;
    }

    private void validateCredential(
            Long credentialId,
            Long expectedVersion) {

        var credential = credentialRepository

                .findByIdForUpdate(credentialId)

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aiven credential not found"));

        if (!Objects.equals(
                credential.getVersion(),
                expectedVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Credential changed during synchronization");
        }

        if (!credential.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential is disabled");
        }

        if (credential.getExpiresAt() != null
                && !credential.getExpiresAt()
                        .isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }
    }

    private record OffsetKey(

            String groupName,

            String topicName,

            Integer partition

    ) {
    }
}