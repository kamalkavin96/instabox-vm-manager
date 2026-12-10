package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaTopicResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaTopicDto;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaTopicEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.mapper.kafka.AivenKafkaTopicMapper;

import com.kamalkavin96.backend.aiven.repository.kafka.AivenKafkaTopicRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceRepository;
import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AivenKafkaTopicPersistenceService {

    private final AivenKafkaTopicRepository topicRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    private final AivenKafkaTopicMapper topicMapper;

    /**
     * Retrieve locally synchronized topics.
     */
    @Transactional(readOnly = true)
    public List<AivenKafkaTopicResponse> findTopics(
            Long serviceId,
            boolean includeMissing) {

        requireKafkaService(serviceId);

        List<AivenKafkaTopicEntity> topics =
                includeMissing

                        ? topicRepository
                        .findByService_IdOrderByTopicNameAsc(
                                serviceId
                        )

                        : topicRepository
                        .findByService_IdAndPresentTrueOrderByTopicNameAsc(
                                serviceId
                        );

        return topics.stream()

                .map(AivenKafkaTopicResponse::from)

                .toList();
    }

    /**
     * Synchronize the complete provider topic list.
     */
    @Transactional
    public List<AivenKafkaTopicResponse> syncTopics(
            Long credentialId,
            Long expectedVersion,
            Long serviceId,
            List<AivenKafkaTopicDto> remoteTopics) {

        validateTopics(remoteTopics);

        validateCredential(
                credentialId,
                expectedVersion
        );

        AivenServiceEntity service =
                requireKafkaService(serviceId);

        Instant now = Instant.now();

        List<AivenKafkaTopicEntity> existingTopics =
                topicRepository
                        .findByService_IdOrderByTopicNameAsc(
                                serviceId
                        );

        Map<String, AivenKafkaTopicEntity> existingByName =
                existingTopics.stream()

                        .collect(Collectors.toMap(
                                AivenKafkaTopicEntity::getTopicName,
                                Function.identity()
                        ));

        List<AivenKafkaTopicEntity> activeTopics =
                new ArrayList<>();

        Set<String> remoteNames = new HashSet<>();

        for (AivenKafkaTopicDto remoteTopic : remoteTopics) {

            remoteNames.add(remoteTopic.topicName());

            AivenKafkaTopicEntity entity =
                    existingByName.getOrDefault(
                            remoteTopic.topicName(),
                            new AivenKafkaTopicEntity()
                    );

            topicMapper.updateTopic(
                    remoteTopic,
                    entity,
                    service,
                    now
            );

            activeTopics.add(entity);
        }

        for (AivenKafkaTopicEntity existing : existingTopics) {

            if (!remoteNames.contains(existing.getTopicName())) {

                existing.setPresent(false);

                existing.setSyncedAt(now);
            }
        }

        List<AivenKafkaTopicEntity> savedTopics =
                topicRepository.saveAllAndFlush(activeTopics);

        return savedTopics.stream()

                .map(AivenKafkaTopicResponse::from)

                .sorted(Comparator.comparing(
                        AivenKafkaTopicResponse::topicName
                ))

                .toList();
    }

    private AivenServiceEntity requireKafkaService(
            Long serviceId) {

        AivenServiceEntity service =
                serviceRepository.findById(serviceId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Aiven service not found"
                                )
                        );

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not Kafka"
            );
        }

        return service;
    }

    private void validateCredential(
            Long credentialId,
            Long expectedVersion) {

        var credential =
                credentialRepository
                        .findByIdForUpdate(credentialId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Aiven credential not found"
                                )
                        );

        if (!Objects.equals(
                credential.getVersion(),
                expectedVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Credential changed during synchronization"
            );
        }

        if (!credential.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential is disabled"
            );
        }

        if (credential.getExpiresAt() != null
                && !credential.getExpiresAt().isAfter(
                        Instant.now()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired"
            );
        }
    }

    private void validateTopics(
            List<AivenKafkaTopicDto> topics) {

        if (topics == null) {

            throw invalidTopics();
        }

        Set<String> names = new HashSet<>();

        for (AivenKafkaTopicDto topic : topics) {

            if (topic == null
                    || topic.topicName() == null
                    || topic.topicName().isBlank()
                    || topic.topicName().length() > 249
                    || !names.add(topic.topicName())) {

                throw invalidTopics();
            }
        }
    }

    private ResponseStatusException invalidTopics() {

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Invalid Kafka topic synchronization response"
        );
    }
}