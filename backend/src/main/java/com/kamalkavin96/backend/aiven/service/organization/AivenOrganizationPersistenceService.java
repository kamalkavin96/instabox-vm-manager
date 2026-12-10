package com.kamalkavin96.backend.aiven.service.organization;

import com.kamalkavin96.backend.aiven.dto.client.organization.response.AivenOrganizationDto;
import com.kamalkavin96.backend.aiven.dto.api.organization.response.AivenOrganizationAccessResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationEntity;
import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationAccessEntity;

import com.kamalkavin96.backend.aiven.mapper.organization.AivenOrganizationMapper;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.organization.AivenOrganizationRepository;
import com.kamalkavin96.backend.aiven.repository.organization.AivenOrganizationAccessRepository;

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
public class AivenOrganizationPersistenceService {

        private final AivenOrganizationRepository organizationRepository;

        private final AivenOrganizationAccessRepository accessRepository;

        private final AivenCredentialRepository credentialRepository;

        private final AivenOrganizationMapper organizationMapper;

        @Transactional(readOnly = true)
        public List<AivenOrganizationEntity> findAll() {

                return organizationRepository
                                .findAllByOrderByOrganizationNameAsc();
        }

        @Transactional(readOnly = true)
        public AivenOrganizationEntity findByOrganizationId(
                        String organizationId) {

                return organizationRepository
                                .findByOrganizationId(organizationId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Aiven organization not found"));
        }

        @Transactional(readOnly = true)
        public List<AivenOrganizationEntity> findByCredentialId(
                        Long credentialId) {

                return accessRepository
                                .findAccessibleOrganizations(credentialId)
                                .stream()
                                .map(AivenOrganizationAccessEntity::getOrganization)
                                .toList();
        }

        @Transactional(readOnly = true)
        public List<AivenOrganizationEntity> findByAccountId(
                        String accountId) {

                return organizationRepository.findByAccountId(accountId);
        }

        @Transactional(readOnly = true)
        public boolean hasAccess(

                        Long credentialId,

                        String organizationId) {

                return accessRepository
                                .existsByCredential_IdAndOrganization_OrganizationIdAndAccessibleTrue(
                                                credentialId,
                                                organizationId);
        }

        @Transactional
        public AivenOrganizationEntity saveOrganization(

                        Long credentialId,

                        Long expectedVersion,

                        AivenOrganizationDto dto) {

                validateOrganization(dto);

                AivenCredentialEntity credential = findCredential(credentialId, expectedVersion);

                Instant now = Instant.now();

                AivenOrganizationEntity organization = organizationRepository
                                .findByOrganizationId(dto.organizationId())
                                .orElseGet(AivenOrganizationEntity::new);

                organizationMapper.updateOrganization(
                                dto,
                                organization,
                                now);

                organization = organizationRepository.save(organization);

                AivenOrganizationAccessEntity access = accessRepository
                                .findOrganizationAccess(
                                                credentialId,
                                                dto.organizationId())
                                .orElseGet(AivenOrganizationAccessEntity::new);

                access.setCredential(credential);

                access.setOrganization(organization);

                organizationMapper.updateAccess(access, now);

                accessRepository.save(access);

                return organization;
        }

        @Transactional
        public List<AivenOrganizationEntity> syncOrganizations(

                        Long credentialId,

                        Long expectedVersion,

                        List<AivenOrganizationDto> organizations) {

                validateOrganizations(organizations);

                AivenCredentialEntity credential = findCredential(credentialId, expectedVersion);

                Instant now = Instant.now();

                Set<String> organizationIds = organizations.stream()
                                .map(AivenOrganizationDto::organizationId)
                                .collect(Collectors.toSet());

                Map<String, AivenOrganizationEntity> existingOrganizations = organizationIds.isEmpty()
                                ? new HashMap<>()
                                : organizationRepository
                                                .findByOrganizationIdIn(organizationIds)
                                                .stream()
                                                .collect(Collectors.toMap(
                                                                AivenOrganizationEntity::getOrganizationId,
                                                                Function.identity()));

                Map<String, AivenOrganizationAccessEntity> existingAccess = accessRepository
                                .findAllByCredentialId(credentialId)
                                .stream()
                                .collect(Collectors.toMap(
                                                access -> access.getOrganization()
                                                                .getOrganizationId(),
                                                Function.identity()));

                List<AivenOrganizationEntity> organizationsToSave = new ArrayList<>();

                for (AivenOrganizationDto dto : organizations) {

                        AivenOrganizationEntity organization = existingOrganizations.get(dto.organizationId());

                        if (organization == null) {

                                organization = new AivenOrganizationEntity();
                        }

                        organizationMapper.updateOrganization(
                                        dto,
                                        organization,
                                        now);

                        organizationsToSave.add(organization);
                }

                List<AivenOrganizationEntity> savedOrganizations = organizationRepository.saveAll(
                                organizationsToSave);

                Map<String, AivenOrganizationEntity> savedOrganizationMap = savedOrganizations.stream()
                                .collect(Collectors.toMap(
                                                AivenOrganizationEntity::getOrganizationId,
                                                Function.identity()));

                List<AivenOrganizationAccessEntity> accessToSave = new ArrayList<>();

                for (AivenOrganizationDto dto : organizations) {

                        AivenOrganizationAccessEntity access = existingAccess.remove(dto.organizationId());

                        if (access == null) {

                                access = new AivenOrganizationAccessEntity();
                        }

                        access.setCredential(credential);

                        access.setOrganization(
                                        savedOrganizationMap.get(dto.organizationId()));

                        organizationMapper.updateAccess(access, now);

                        accessToSave.add(access);
                }

                /*
                 * Organizations absent from the latest response are
                 * retained until access can be reliably reconciled.
                 */

                accessRepository.saveAll(accessToSave);

                credential.setLastSyncedAt(now);

                return savedOrganizations;
        }

        private AivenCredentialEntity findCredential(

                        Long credentialId,

                        Long expectedVersion) {

                AivenCredentialEntity credential = credentialRepository.findByIdForUpdate(credentialId)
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
                                !credential.getExpiresAt().isAfter(Instant.now())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Aiven credential has expired");
                }

                return credential;
        }

        private void validateOrganization(
                        AivenOrganizationDto organization) {

                if (organization == null ||
                                organization.organizationId() == null ||
                                organization.organizationId().isBlank() ||
                                organization.organizationName() == null ||
                                organization.organizationName().isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid organization data received from Aiven");
                }
        }

        private void validateOrganizations(
                        List<AivenOrganizationDto> organizations) {

                if (organizations == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Aiven organization list cannot be null");
                }

                Set<String> organizationIds = new HashSet<>();

                for (AivenOrganizationDto organization : organizations) {

                        validateOrganization(organization);

                        if (!organizationIds.add(
                                        organization.organizationId())) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Duplicate organization in Aiven response");
                        }
                }
        }

        @Transactional(readOnly = true)
        public List<AivenOrganizationAccessResponse> getOrganizationAccessDetails(String organizationId) {

                if (!organizationRepository.existsByOrganizationId(
                                organizationId)) {

                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Aiven organization not found");
                }

                return accessRepository
                                .findOrganizationAccessDetails(organizationId)
                                .stream()
                                .map(AivenOrganizationAccessResponse::from)
                                .toList();
        }
}