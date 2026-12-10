package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConfigResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConfigDto;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConfigSchemaResponse;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConfigEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.repository.kafka.AivenKafkaConfigRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceRepository;
import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;

import com.kamalkavin96.backend.aiven.policy.kafka.AivenKafkaConfigPolicy;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AivenKafkaConfigPersistenceService {

    private final AivenKafkaConfigRepository configRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    private final AivenKafkaConfigPolicy configPolicy;

    /**
     * Retrieve local Kafka configuration.
     */
    @Transactional(readOnly = true)
    public AivenKafkaConfigResponse findConfiguration(
            Long serviceId) {

        requireKafkaService(serviceId);

        return configRepository

                .findByService_Id(serviceId)

                .map(AivenKafkaConfigResponse::from)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Kafka configuration has not been synchronized"
                        )
                );
    }

    /**
     * Save configuration and schema observations.
     */
    @Transactional
    public AivenKafkaConfigResponse saveConfiguration(
            Long credentialId,
            Long expectedCredentialVersion,
            Long serviceId,
            Long expectedServiceVersion,
            Instant observationStartedAt,
            AivenKafkaConfigDto configuration,
            AivenKafkaConfigSchemaResponse schema) {

        validateCredential(
                credentialId,
                expectedCredentialVersion
        );

        AivenServiceEntity service =
                requireKafkaService(serviceId);

        if (!Objects.equals(
                service.getVersion(),
                expectedServiceVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Kafka service changed during synchronization"
            );
        }

        if (configuration == null && schema == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Configuration or schema is required"
            );
        }

        var entity = configRepository

                .findByService_Id(serviceId)

                .orElseGet(AivenKafkaConfigEntity::new);

        if (entity.getUpdatedAt() != null
                && entity.getUpdatedAt()
                .isAfter(observationStartedAt)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A newer Kafka configuration observation exists"
            );
        }

        entity.setService(service);

        Instant now = Instant.now();

        if (configuration != null) {

            if (!service.getServiceName()
                    .equals(configuration.serviceName())
                    || !"kafka".equals(configuration.serviceType())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Kafka configuration identity mismatch"
                );
            }

            entity.setServiceVersion(
                    configuration.serviceVersion()
            );

            entity.setUserConfig(
                    configPolicy.sanitizeConfiguration(
                            configuration.userConfig()
                    )
            );

            entity.setConfigSyncedAt(now);
        }

        if (schema != null) {

            entity.setDefaultVersion(
                    schema.defaultVersion()
            );

            entity.setLatestAvailableVersion(
                    schema.latestAvailableVersion()
            );

            entity.setConfigSchema(
                    configPolicy.sanitizeSchema(
                            schema.userConfigSchema()
                    )
            );

            entity.setSchemaSyncedAt(now);
        }

        return AivenKafkaConfigResponse.from(

                configRepository.saveAndFlush(entity)
        );
    }

    private AivenServiceEntity requireKafkaService(
            Long serviceId) {

        var service = serviceRepository.findById(serviceId)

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

        var credential = credentialRepository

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
                && !credential.getExpiresAt()
                .isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired"
            );
        }
    }
}