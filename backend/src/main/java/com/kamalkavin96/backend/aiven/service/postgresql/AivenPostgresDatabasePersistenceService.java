package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresDatabaseResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresDatabaseDto;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresDatabaseEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.postgresql.AivenPostgresDatabaseRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceRepository;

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
public class AivenPostgresDatabasePersistenceService {

    private final AivenPostgresDatabaseRepository databaseRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    /**
     * Retrieve locally stored databases.
     */
    @Transactional(readOnly = true)
    public List<AivenPostgresDatabaseResponse> findDatabases(

            Long serviceId,

            boolean includeMissing) {

        requirePostgresService(serviceId);

        List<AivenPostgresDatabaseEntity> databases = includeMissing

                ? databaseRepository
                        .findByService_IdOrderByDatabaseNameAsc(
                                serviceId)

                : databaseRepository
                        .findByService_IdAndPresentTrueOrderByDatabaseNameAsc(
                                serviceId);

        return databases.stream()
                .map(AivenPostgresDatabaseResponse::from)
                .toList();
    }

    /**
     * Synchronize a complete database listing.
     */
    @Transactional
    public List<AivenPostgresDatabaseResponse> syncDatabases(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            List<AivenPostgresDatabaseDto> databases) {

        validateDatabases(databases);

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requirePostgresService(serviceId);

        Instant now = Instant.now();

        Map<String, AivenPostgresDatabaseEntity> existing = databaseRepository
                .findByService_IdOrderByDatabaseNameAsc(
                        serviceId)
                .stream()
                .collect(Collectors.toMap(
                        AivenPostgresDatabaseEntity::getDatabaseName,
                        Function.identity()));

        List<AivenPostgresDatabaseEntity> activeDatabases = new ArrayList<>(databases.size());

        for (AivenPostgresDatabaseDto dto : databases) {

            AivenPostgresDatabaseEntity entity = existing.remove(dto.databaseName());

            if (entity == null) {

                entity = new AivenPostgresDatabaseEntity();

                entity.setService(service);

                entity.setDatabaseName(
                        dto.databaseName());
            }

            entity.setPresent(true);

            entity.setLastSeenAt(now);

            entity.setSyncedAt(now);

            activeDatabases.add(entity);
        }

        /*
         * Databases absent from a successful full listing
         * are marked missing instead of permanently removed.
         */

        for (AivenPostgresDatabaseEntity missing : existing.values()) {

            missing.setPresent(false);

            missing.setSyncedAt(now);
        }

        List<AivenPostgresDatabaseEntity> saved = databaseRepository.saveAllAndFlush(
                activeDatabases);

        return saved.stream()
                .map(AivenPostgresDatabaseResponse::from)
                .sorted(Comparator.comparing(
                        AivenPostgresDatabaseResponse::databaseName))
                .toList();
    }

    /**
     * Mark a database missing after successful remote deletion.
     */
    @Transactional
    public void markDatabaseDeleted(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            String databaseName) {

        validateCredential(
                credentialId,
                expectedVersion);

        requirePostgresService(serviceId);

        databaseRepository
                .findByService_IdAndDatabaseName(
                        serviceId,
                        databaseName)
                .ifPresent(entity -> {

                    entity.setPresent(false);

                    entity.setSyncedAt(
                            Instant.now());
                });
    }

    /**
     * Resolve and validate the parent service.
     */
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

    /**
     * Validate the credential snapshot before persistence.
     */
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
                !credential.getExpiresAt().isAfter(
                        Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }
    }

    private void validateDatabases(
            List<AivenPostgresDatabaseDto> databases) {

        if (databases == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid database listing response");
        }

        Set<String> names = new HashSet<>();

        for (AivenPostgresDatabaseDto database : databases) {

            if (database == null ||
                    database.databaseName() == null ||
                    database.databaseName().isBlank() ||
                    database.databaseName().length() > 255 ||
                    !names.add(database.databaseName())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid or duplicate database received");
            }
        }
    }
}