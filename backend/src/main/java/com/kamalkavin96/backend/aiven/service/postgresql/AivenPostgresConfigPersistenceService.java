package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresConfigResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.*;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresConfigEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.postgresql.AivenPostgresConfigRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AivenPostgresConfigPersistenceService {

    private static final Set<String> APPROVED_PG_SETTINGS = Set.of(
            "log_min_duration_statement",
            "idle_in_transaction_session_timeout",
            "statement_timeout",
            "lock_timeout",
            "max_parallel_workers",
            "max_parallel_workers_per_gather");

    private final AivenPostgresConfigRepository configRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    private final ObjectMapper objectMapper;

    /**
     * Retrieve locally stored configuration.
     */
    @Transactional(readOnly = true)
    public AivenPostgresConfigResponse findConfiguration(
            Long serviceId) {

        requirePostgresService(serviceId);

        return configRepository

                .findByService_Id(serviceId)

                .map(AivenPostgresConfigResponse::from)

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Configuration not synchronized"));
    }

    /**
     * Save configuration and schema inventory.
     */
    @Transactional
    public AivenPostgresConfigResponse saveConfiguration(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            String expectedProjectId,

            String expectedServiceName,

            AivenPostgresConfigDto configuration,

            AivenPostgresConfigSchemaResponse schema) {

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requirePostgresService(serviceId);

        if (!Objects.equals(
                expectedProjectId,
                service.getProject().getProjectId()) ||

                !Objects.equals(
                        expectedServiceName,
                        service.getServiceName())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Service identity changed during synchronization");
        }

        AivenPostgresConfigEntity entity = configRepository

                .findByService_Id(serviceId)

                .orElseGet(() -> {

                    AivenPostgresConfigEntity created = new AivenPostgresConfigEntity();

                    created.setService(service);

                    return created;
                });

        Instant now = Instant.now();

        if (configuration != null) {

            entity.setServiceVersion(
                    configuration.serviceVersion());

            entity.setUserConfig(
                    filterConfiguration(
                            configuration.userConfig()));

            entity.setConfigSyncedAt(now);
        }

        if (schema != null) {

            entity.setDefaultVersion(
                    schema.defaultVersion());

            entity.setLatestAvailableVersion(
                    schema.latestAvailableVersion());

            entity.setConfigSchema(
                    schema.userConfigSchema());

            entity.setSchemaSyncedAt(now);
        }

        return AivenPostgresConfigResponse.from(
                configRepository.saveAndFlush(entity));
    }

    /**
     * Keep only explicitly approved numeric settings.
     */
    private JsonNode filterConfiguration(JsonNode source) {

        ObjectNode result = objectMapper.createObjectNode();

        if (source == null || !source.isObject()) {

            return result;
        }

        JsonNode pg = source.path("pg");

        if (!pg.isObject()) {

            return result;
        }

        ObjectNode approved = objectMapper.createObjectNode();

        for (String name : APPROVED_PG_SETTINGS) {

            JsonNode value = pg.get(name);

            if (value != null &&
                    value.isIntegralNumber()) {

                approved.set(name, value);
            }
        }

        if (!approved.isEmpty()) {

            result.set("pg", approved);
        }

        return result;
    }

    private AivenServiceEntity requirePostgresService(
            Long serviceId) {

        AivenServiceEntity service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aiven service not found"));

        if (!"pg".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not PostgreSQL");
        }

        return service;
    }

    private void validateCredential(

            Long credentialId,

            Long expectedVersion) {

        AivenCredentialEntity credential = credentialRepository
                .findByIdForUpdate(credentialId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aiven credential not found"));

        if (!Objects.equals(
                credential.getVersion(),
                expectedVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential changed during the operation");
        }

        if (!credential.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential is disabled");
        }

        if (credential.getExpiresAt() != null &&
                !credential.getExpiresAt()
                        .isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }
    }
}