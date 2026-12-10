package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaAclResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaAclDto;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaAclEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.mapper.kafka.AivenKafkaAclMapper;

import com.kamalkavin96.backend.aiven.repository.kafka.AivenKafkaAclRepository;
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
public class AivenKafkaAclPersistenceService {

    private final AivenKafkaAclRepository aclRepository;

    private final AivenServiceRepository serviceRepository;

    private final AivenCredentialRepository credentialRepository;

    private final AivenKafkaAclMapper aclMapper;

    /**
     * Retrieve locally synchronized ACLs.
     */
    @Transactional(readOnly = true)
    public List<AivenKafkaAclResponse> findAcls(
            Long serviceId,
            boolean includeMissing) {

        requireKafkaService(serviceId);

        var acls = includeMissing

                ? aclRepository
                        .findByService_IdOrderByUsernameAscTopicAsc(
                                serviceId)

                : aclRepository
                        .findByService_IdAndPresentTrueOrderByUsernameAscTopicAsc(
                                serviceId);

        return acls.stream()

                .map(AivenKafkaAclResponse::from)

                .toList();
    }

    /**
     * Retrieve an individual local ACL.
     */
    @Transactional(readOnly = true)
    public AivenKafkaAclResponse findAcl(
            Long serviceId,
            String aclId) {

        requireKafkaService(serviceId);

        return aclRepository

                .findByService_IdAndAclId(
                        serviceId,
                        aclId)

                .map(AivenKafkaAclResponse::from)

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Kafka ACL not found locally"));
    }

    /**
     * Synchronize the provider ACL inventory.
     */
    @Transactional
    public List<AivenKafkaAclResponse> syncAcls(
            Long credentialId,
            Long expectedVersion,
            Long serviceId,
            List<AivenKafkaAclDto> remoteAcls) {

        validateAcls(remoteAcls);

        validateCredential(
                credentialId,
                expectedVersion);

        AivenServiceEntity service = requireKafkaService(serviceId);

        Instant now = Instant.now();

        List<AivenKafkaAclEntity> existingAcls = aclRepository
                .findByService_IdOrderByUsernameAscTopicAsc(
                        serviceId);

        Map<String, AivenKafkaAclEntity> existingById = existingAcls.stream()

                .collect(Collectors.toMap(
                        AivenKafkaAclEntity::getAclId,
                        Function.identity()));

        List<AivenKafkaAclEntity> activeAcls = new ArrayList<>();

        Set<String> remoteIds = new HashSet<>();

        for (AivenKafkaAclDto remoteAcl : remoteAcls) {

            remoteIds.add(remoteAcl.aclId());

            AivenKafkaAclEntity entity = existingById.getOrDefault(

                    remoteAcl.aclId(),

                    new AivenKafkaAclEntity());

            aclMapper.updateAcl(
                    remoteAcl,
                    entity,
                    service,
                    now);

            activeAcls.add(entity);
        }

        for (AivenKafkaAclEntity existing : existingAcls) {

            if (!remoteIds.contains(existing.getAclId())) {

                existing.setPresent(false);

                existing.setSyncedAt(now);
            }
        }

        return aclRepository

                .saveAllAndFlush(activeAcls)

                .stream()

                .map(AivenKafkaAclResponse::from)

                .sorted(
                        Comparator
                                .comparing(
                                        AivenKafkaAclResponse::username)
                                .thenComparing(
                                        AivenKafkaAclResponse::topic)
                                .thenComparing(
                                        AivenKafkaAclResponse::aclId))

                .toList();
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

    private void validateAcls(
            List<AivenKafkaAclDto> acls) {

        if (acls == null) {

            throw invalidAcls();
        }

        Set<String> aclIds = new HashSet<>();

        Set<String> permissions = Set.of("read", "write", "readwrite", "admin");

        for (AivenKafkaAclDto acl : acls) {

            if (acl == null
                    || acl.aclId() == null
                    || acl.aclId().isBlank()
                    || acl.aclId().length() > 255
                    || acl.username() == null
                    || acl.username().isBlank()
                    || acl.username().length() > 64
                    || acl.topic() == null
                    || acl.topic().isBlank()
                    || acl.topic().length() > 249
                    || acl.permission() == null
                    || !permissions.contains(acl.permission())
                    || !aclIds.add(acl.aclId())) {

                throw invalidAcls();
            }
        }
    }

    private ResponseStatusException invalidAcls() {

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Invalid Kafka ACL synchronization response");
    }
}