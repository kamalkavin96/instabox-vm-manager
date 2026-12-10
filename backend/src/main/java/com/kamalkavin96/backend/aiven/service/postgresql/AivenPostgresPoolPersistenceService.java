package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresPoolResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresPoolDto;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresPoolEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.postgresql.AivenPostgresPoolRepository;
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
public class AivenPostgresPoolPersistenceService {

    private final AivenPostgresPoolRepository poolRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    /**
     * Retrieve locally stored connection pools.
     */
    @Transactional(readOnly = true)
    public List<AivenPostgresPoolResponse> findPools(

            Long serviceId,

            boolean includeMissing) {

        requirePostgresService(serviceId);

        List<AivenPostgresPoolEntity> pools = includeMissing

                ? poolRepository
                        .findByService_IdOrderByPoolNameAsc(
                                serviceId)

                : poolRepository
                        .findByService_IdAndPresentTrueOrderByPoolNameAsc(
                                serviceId);

        return pools.stream()
                .map(AivenPostgresPoolResponse::from)
                .toList();
    }

    /**
     * Retrieve a locally stored connection pool.
     */
    @Transactional(readOnly = true)
    public AivenPostgresPoolResponse findPool(

            Long serviceId,

            String poolName) {

        requirePostgresService(serviceId);

        return poolRepository

                .findByService_IdAndPoolName(
                        serviceId,
                        poolName)

                .map(AivenPostgresPoolResponse::from)

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Connection pool not found"));
    }

    /**
     * Synchronize connection pool inventory.
     */
    @Transactional
    public List<AivenPostgresPoolResponse> syncPools(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            List<AivenPostgresPoolDto> pools) {

        validatePools(pools);

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requirePostgresService(serviceId);

        Instant now = Instant.now();

        Map<String, AivenPostgresPoolEntity> existing = poolRepository
                .findByService_IdOrderByPoolNameAsc(
                        serviceId)
                .stream()
                .collect(Collectors.toMap(
                        AivenPostgresPoolEntity::getPoolName,
                        Function.identity()));

        List<AivenPostgresPoolEntity> discovered = new ArrayList<>(pools.size());

        for (AivenPostgresPoolDto dto : pools) {

            AivenPostgresPoolEntity entity = existing.remove(dto.poolName());

            if (entity == null) {

                entity = new AivenPostgresPoolEntity();

                entity.setService(service);

                entity.setPoolName(dto.poolName());
            }

            updatePool(entity, dto, now);

            discovered.add(entity);
        }

        /*
         * Retain undiscovered pools until completeness
         * of the remote collection is established.
         */

        List<AivenPostgresPoolEntity> saved = poolRepository.saveAllAndFlush(discovered);

        return saved.stream()

                .map(AivenPostgresPoolResponse::from)

                .sorted(Comparator.comparing(
                        AivenPostgresPoolResponse::poolName))

                .toList();
    }

    /**
     * Mark a remotely deleted connection pool.
     */
    @Transactional
    public void markPoolDeleted(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            String poolName) {

        validateCredential(
                credentialId,
                expectedVersion);

        requirePostgresService(serviceId);

        poolRepository

                .findByService_IdAndPoolName(
                        serviceId,
                        poolName)

                .ifPresent(entity -> {

                    entity.setPresent(false);

                    entity.setSyncedAt(
                            Instant.now());
                });
    }

    /**
     * Update non-sensitive pool properties.
     */
    private void updatePool(

            AivenPostgresPoolEntity entity,

            AivenPostgresPoolDto dto,

            Instant now) {

        entity.setDatabaseName(dto.database());

        entity.setUsername(dto.username());

        entity.setPoolMode(dto.poolMode());

        entity.setPoolSize(dto.poolSize());

        entity.setPresent(true);

        entity.setLastSeenAt(now);

        entity.setSyncedAt(now);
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
                !credential.getExpiresAt().isAfter(
                        Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }
    }

    private void validatePools(
            List<AivenPostgresPoolDto> pools) {

        if (pools == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid connection pool listing");
        }

        Set<String> names = new HashSet<>();

        for (AivenPostgresPoolDto pool : pools) {

            if (pool == null ||
                    pool.poolName() == null ||
                    pool.poolName().isBlank() ||
                    !names.add(pool.poolName())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid or duplicate connection pool");
            }
        }
    }
}