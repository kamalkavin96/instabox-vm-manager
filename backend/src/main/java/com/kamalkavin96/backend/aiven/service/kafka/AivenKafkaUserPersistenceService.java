package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaUserResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaUserDto;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaUserEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.mapper.kafka.AivenKafkaUserMapper;

import com.kamalkavin96.backend.aiven.repository.kafka.AivenKafkaUserRepository;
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
public class AivenKafkaUserPersistenceService {

    private final AivenKafkaUserRepository userRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    private final AivenKafkaUserMapper userMapper;

    /**
     * Retrieve locally synchronized Kafka users.
     */
    @Transactional(readOnly = true)
    public List<AivenKafkaUserResponse> findUsers(
            Long serviceId,
            boolean includeMissing) {

        requireKafkaService(serviceId);

        List<AivenKafkaUserEntity> users = includeMissing

                ? userRepository
                        .findByService_IdOrderByUsernameAsc(
                                serviceId)

                : userRepository
                        .findByService_IdAndPresentTrueOrderByUsernameAsc(
                                serviceId);

        return users.stream()

                .map(AivenKafkaUserResponse::from)

                .toList();
    }

    /**
     * Retrieve an individual local user.
     */
    @Transactional(readOnly = true)
    public AivenKafkaUserResponse findUser(
            Long serviceId,
            String username) {

        requireKafkaService(serviceId);

        return userRepository

                .findByService_IdAndUsername(
                        serviceId,
                        username)

                .map(AivenKafkaUserResponse::from)

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Kafka user not found locally"));
    }

    /**
     * Synchronize Kafka users.
     */
    @Transactional
    public List<AivenKafkaUserResponse> syncUsers(
            Long credentialId,
            Long expectedVersion,
            Long serviceId,
            List<AivenKafkaUserDto> remoteUsers) {

        validateUsers(remoteUsers);

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requireKafkaService(serviceId);

        Instant now = Instant.now();

        List<AivenKafkaUserEntity> existingUsers = userRepository
                .findByService_IdOrderByUsernameAsc(
                        serviceId);

        Map<String, AivenKafkaUserEntity> existingByUsername = existingUsers.stream()

                .collect(Collectors.toMap(
                        AivenKafkaUserEntity::getUsername,
                        Function.identity()));

        List<AivenKafkaUserEntity> activeUsers = new ArrayList<>();

        for (AivenKafkaUserDto remoteUser : remoteUsers) {

            AivenKafkaUserEntity entity = existingByUsername.getOrDefault(

                    remoteUser.username(),

                    new AivenKafkaUserEntity());

            userMapper.updateUser(
                    remoteUser,
                    entity,
                    service,
                    now);

            activeUsers.add(entity);
        }

        return userRepository

                .saveAllAndFlush(activeUsers)

                .stream()

                .map(AivenKafkaUserResponse::from)

                .sorted(Comparator.comparing(
                        AivenKafkaUserResponse::username))

                .toList();
    }

    /**
     * Mark an explicitly deleted user as missing.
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

        requireKafkaService(serviceId);

        userRepository

                .findByService_IdAndUsername(
                        serviceId,
                        username)

                .ifPresent(user -> {

                    user.setPresent(false);

                    user.setSyncedAt(Instant.now());
                });
    }

    private AivenServiceEntity requireKafkaService(
            Long serviceId) {

        AivenServiceEntity service = serviceRepository.findById(serviceId)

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
                && !credential.getExpiresAt().isAfter(
                        Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }
    }

    private void validateUsers(
            List<AivenKafkaUserDto> users) {

        if (users == null) {

            throw invalidUsers();
        }

        Set<String> usernames = new HashSet<>();

        for (AivenKafkaUserDto user : users) {

            if (user == null
                    || user.username() == null
                    || user.username().isBlank()
                    || user.username().length() > 64
                    || !usernames.add(user.username())) {

                throw invalidUsers();
            }
        }
    }

    private ResponseStatusException invalidUsers() {

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Invalid Kafka user synchronization response");
    }
}