package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresUserResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresUserDto;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresUserEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.postgresql.AivenPostgresUserRepository;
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
public class AivenPostgresUserPersistenceService {

    private final AivenPostgresUserRepository userRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    /**
     * Retrieve locally stored users.
     */
    @Transactional(readOnly = true)
    public List<AivenPostgresUserResponse> findUsers(

            Long serviceId,

            boolean includeMissing) {

        requirePostgresService(serviceId);

        List<AivenPostgresUserEntity> users = includeMissing

                ? userRepository
                        .findByService_IdOrderByUsernameAsc(
                                serviceId)

                : userRepository
                        .findByService_IdAndPresentTrueOrderByUsernameAsc(
                                serviceId);

        return users.stream()
                .map(AivenPostgresUserResponse::from)
                .toList();
    }

    /**
     * Synchronize discovered users.
     */
    @Transactional
    public List<AivenPostgresUserResponse> syncUsers(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            List<AivenPostgresUserDto> users) {

        validateUsers(users);

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requirePostgresService(serviceId);

        Instant now = Instant.now();

        Map<String, AivenPostgresUserEntity> existing = userRepository
                .findByService_IdOrderByUsernameAsc(
                        serviceId)
                .stream()
                .collect(Collectors.toMap(
                        AivenPostgresUserEntity::getUsername,
                        Function.identity()));

        List<AivenPostgresUserEntity> discovered = new ArrayList<>();

        for (AivenPostgresUserDto dto : users) {

            AivenPostgresUserEntity entity = existing.remove(dto.username());

            if (entity == null) {

                entity = new AivenPostgresUserEntity();

                entity.setService(service);

                entity.setUsername(dto.username());
            }

            updateUser(entity, dto, now);

            discovered.add(entity);
        }

        /*
         * Retain users absent from the response.
         * Service details may be permission-filtered.
         */

        List<AivenPostgresUserEntity> saved = userRepository.saveAllAndFlush(discovered);

        return saved.stream()

                .map(AivenPostgresUserResponse::from)

                .sorted(Comparator.comparing(
                        AivenPostgresUserResponse::username))

                .toList();
    }

    /**
     * Mark a user missing after remote deletion.
     */
    @Transactional
    public void markUserDeleted(

            Long credentialId,

            Long expectedVersion,

            Long serviceId,

            String username) {

        validateCredential(
                credentialId,
                expectedVersion);

        requirePostgresService(serviceId);

        userRepository
                .findByService_IdAndUsername(
                        serviceId,
                        username)
                .ifPresent(entity -> {

                    entity.setPresent(false);

                    entity.setSyncedAt(
                            Instant.now());
                });
    }

    /**
     * Update non-sensitive user metadata.
     */
    private void updateUser(

            AivenPostgresUserEntity entity,

            AivenPostgresUserDto dto,

            Instant now) {

        if (dto.type() != null) {

            entity.setUserType(dto.type());
        }

        if (dto.passwordEncryptionType() != null) {

            entity.setPasswordEncryptionType(
                    dto.passwordEncryptionType());
        }

        if (dto.passwordUpdatedTime() != null) {

            entity.setPasswordUpdatedAt(
                    dto.passwordUpdatedTime());
        }

        if (dto.accessControl() != null &&
                dto.accessControl()
                        .pgAllowReplication() != null) {

            entity.setReplicationAllowed(
                    dto.accessControl()
                            .pgAllowReplication());
        }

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

    private void validateUsers(
            List<AivenPostgresUserDto> users) {

        if (users == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid user listing response");
        }

        Set<String> usernames = new HashSet<>();

        for (AivenPostgresUserDto user : users) {

            if (user == null ||
                    user.username() == null ||
                    user.username().isBlank() ||
                    user.username().length() > 255 ||
                    !usernames.add(user.username())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid or duplicate user received");
            }
        }
    }
}