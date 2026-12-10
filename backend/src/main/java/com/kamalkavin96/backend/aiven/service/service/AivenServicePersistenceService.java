package com.kamalkavin96.backend.aiven.service.service;

import com.kamalkavin96.backend.aiven.dto.client.service.response.AivenServiceDto;
import com.kamalkavin96.backend.aiven.dto.api.service.response.AivenServiceAccessResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceAccessEntity;

import com.kamalkavin96.backend.aiven.mapper.service.AivenServiceMapper;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.project.AivenProjectRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceRepository;
import com.kamalkavin96.backend.aiven.repository.service.AivenServiceAccessRepository;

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
public class AivenServicePersistenceService {

        private final AivenServiceRepository serviceRepository;

        private final AivenServiceAccessRepository accessRepository;

        private final AivenProjectRepository projectRepository;

        private final AivenCredentialRepository credentialRepository;

        private final AivenServiceMapper serviceMapper;

        /**
         * Find all locally stored services.
         */
        @Transactional(readOnly = true)
        public List<AivenServiceEntity> findAll() {

                return serviceRepository
                                .findAllByOrderByServiceNameAsc();
        }

        /**
         * Find services by native Aiven service type.
         */
        @Transactional(readOnly = true)
        public List<AivenServiceEntity> findByServiceType(
                        String serviceType) {

                return serviceRepository
                                .findByServiceTypeOrderByServiceNameAsc(
                                                serviceType);
        }

        /**
         * Find all services under a project.
         */
        @Transactional(readOnly = true)
        public List<AivenServiceEntity> findByProject(

                        String organizationId,

                        String projectId) {

                AivenProjectEntity project = findProject(
                                organizationId,
                                projectId);

                return serviceRepository
                                .findByProject_IdOrderByServiceNameAsc(
                                                project.getId());
        }

        /**
         * Find services by organization.
         */
        @Transactional(readOnly = true)
        public List<AivenServiceEntity> findByOrganizationId(
                        String organizationId) {

                return serviceRepository
                                .findByProject_OrganizationIdOrderByServiceNameAsc(
                                                organizationId);
        }

        /**
         * Find services discovered through a credential.
         */
        @Transactional(readOnly = true)
        public List<AivenServiceEntity> findByCredentialId(
                        Long credentialId) {

                return accessRepository
                                .findAccessibleServices(credentialId)
                                .stream()
                                .map(AivenServiceAccessEntity::getService)
                                .toList();
        }

        /**
         * Find a specific locally stored service.
         */
        @Transactional(readOnly = true)
        public AivenServiceEntity findService(

                        String organizationId,

                        String projectId,

                        String serviceName) {

                AivenProjectEntity project = findProject(
                                organizationId,
                                projectId);

                return serviceRepository
                                .findByProject_IdAndServiceName(
                                                project.getId(),
                                                serviceName)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Aiven service not found"));
        }

        /**
         * Check previously discovered credential access.
         */
        @Transactional(readOnly = true)
        public boolean hasAccess(

                        Long credentialId,

                        Long serviceId) {

                return accessRepository
                                .existsByCredential_IdAndService_IdAndAccessibleTrue(
                                                credentialId,
                                                serviceId);
        }

        /**
         * Save an individual service and its access mapping.
         */
        @Transactional
        public AivenServiceEntity saveService(

                        Long credentialId,

                        Long expectedVersion,

                        String organizationId,

                        String projectId,

                        AivenServiceDto dto,

                        boolean fullDetails) {

                validateService(projectId, dto);

                AivenCredentialEntity credential = findCredential(
                                credentialId,
                                expectedVersion);

                AivenProjectEntity project = findProject(
                                organizationId,
                                projectId);

                Instant now = Instant.now();

                AivenServiceEntity service = serviceRepository
                                .findByProject_IdAndServiceName(
                                                project.getId(),
                                                dto.serviceName())
                                .orElseGet(AivenServiceEntity::new);

                serviceMapper.updateService(
                                dto,
                                service,
                                project,
                                now,
                                fullDetails);

                service = serviceRepository.save(service);

                AivenServiceAccessEntity access = accessRepository
                                .findServiceAccess(
                                                credentialId,
                                                project.getId(),
                                                dto.serviceName())
                                .orElseGet(
                                                AivenServiceAccessEntity::new);

                access.setCredential(credential);

                access.setService(service);

                serviceMapper.updateAccess(access, now);

                accessRepository.save(access);

                return service;
        }

        /**
         * Synchronize services belonging to a project.
         */
        @Transactional
        public List<AivenServiceEntity> syncServices(

                        Long credentialId,

                        Long expectedVersion,

                        String organizationId,

                        String projectId,

                        List<AivenServiceDto> services) {

                validateServices(projectId, services);

                AivenCredentialEntity credential = findCredential(
                                credentialId,
                                expectedVersion);

                AivenProjectEntity project = findProject(
                                organizationId,
                                projectId);

                Instant now = Instant.now();

                Set<String> serviceNames = services.stream()
                                .map(AivenServiceDto::serviceName)
                                .collect(Collectors.toSet());

                Map<String, AivenServiceEntity> existingServices = serviceNames.isEmpty()
                                ? new HashMap<>()
                                : serviceRepository
                                                .findByProject_IdAndServiceNameIn(
                                                                project.getId(),
                                                                serviceNames)
                                                .stream()
                                                .collect(Collectors.toMap(
                                                                AivenServiceEntity::getServiceName,
                                                                Function.identity()));

                Map<String, AivenServiceAccessEntity> existingAccess = accessRepository
                                .findAllByCredentialAndProject(
                                                credentialId,
                                                project.getId())
                                .stream()
                                .collect(Collectors.toMap(
                                                access -> access.getService()
                                                                .getServiceName(),
                                                Function.identity()));

                List<AivenServiceEntity> servicesToSave = new ArrayList<>(services.size());

                for (AivenServiceDto dto : services) {

                        AivenServiceEntity service = existingServices.get(dto.serviceName());

                        if (service == null) {

                                service = new AivenServiceEntity();
                        }

                        serviceMapper.updateService(
                                        dto,
                                        service,
                                        project,
                                        now,
                                        false);

                        servicesToSave.add(service);
                }

                List<AivenServiceEntity> savedServices = serviceRepository.saveAll(servicesToSave);

                Map<String, AivenServiceEntity> savedServiceMap = savedServices.stream()
                                .collect(Collectors.toMap(
                                                AivenServiceEntity::getServiceName,
                                                Function.identity()));

                List<AivenServiceAccessEntity> accessToSave = new ArrayList<>(services.size());

                for (AivenServiceDto dto : services) {

                        AivenServiceAccessEntity access = existingAccess.get(dto.serviceName());

                        if (access == null) {

                                access = new AivenServiceAccessEntity();
                        }

                        access.setCredential(credential);

                        access.setService(
                                        savedServiceMap.get(dto.serviceName()));

                        serviceMapper.updateAccess(access, now);

                        accessToSave.add(access);
                }

                accessRepository.saveAll(accessToSave);

                /*
                 * Preserve previously discovered services and access
                 * mappings when they are absent from a listing response.
                 */

                credential.setLastSyncedAt(now);

                return savedServices;
        }

        /**
         * Mark a previously discovered access mapping unavailable.
         */
        @Transactional
        public void markServiceInaccessible(

                        Long credentialId,

                        Long expectedVersion,

                        String organizationId,

                        String projectId,

                        String serviceName) {

                findCredential(
                                credentialId,
                                expectedVersion);

                AivenProjectEntity project = findProject(
                                organizationId,
                                projectId);

                accessRepository
                                .findServiceAccess(
                                                credentialId,
                                                project.getId(),
                                                serviceName)
                                .ifPresent(access -> {

                                        access.setAccessible(false);

                                        access.setSyncedAt(Instant.now());
                                });
        }

        /**
         * Remove local service information after remote deletion.
         */
        @Transactional
        public void deleteService(

                        Long credentialId,

                        Long expectedVersion,

                        String organizationId,

                        String projectId,

                        String serviceName) {

                findCredential(
                                credentialId,
                                expectedVersion);

                AivenProjectEntity project = findProject(
                                organizationId,
                                projectId);

                serviceRepository
                                .findByProject_IdAndServiceName(
                                                project.getId(),
                                                serviceName)
                                .ifPresent(serviceRepository::delete);
        }

        /**
         * Update local service management preferences.
         */
        @Transactional
        public AivenServiceEntity updateLocalSettings(

                        String organizationId,

                        String projectId,

                        String serviceName,

                        String description,

                        Boolean enabled) {

                AivenServiceEntity service = findService(
                                organizationId,
                                projectId,
                                serviceName);

                if (description != null) {

                        if (description.length() > 1000) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "Description cannot exceed 1000 characters");
                        }

                        service.setDescription(description);
                }

                if (enabled != null) {

                        service.setEnabled(enabled);
                }

                return serviceRepository.save(service);
        }

        /**
         * Resolve the locally synchronized project.
         */
        private AivenProjectEntity findProject(

                        String organizationId,

                        String projectId) {

                return projectRepository
                                .findByOrganizationIdAndProjectId(
                                                organizationId,
                                                projectId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Aiven project not found locally. Synchronize the project first."));
        }

        /**
         * Validate and lock the credential before persistence.
         */
        private AivenCredentialEntity findCredential(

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
                                !credential.getExpiresAt().isAfter(Instant.now())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Aiven credential has expired");
                }

                return credential;
        }

        /**
         * Validate service identity.
         */
        private void validateService(

                        String projectId,

                        AivenServiceDto service) {

                if (service == null ||
                                service.serviceName() == null ||
                                service.serviceName().isBlank() ||
                                service.serviceType() == null ||
                                service.serviceType().isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid service data received from Aiven");
                }

                if (service.project() != null &&
                                !Objects.equals(
                                                projectId,
                                                service.project())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Service project does not match the requested project");
                }
        }

        /**
         * Validate a complete synchronization response.
         */
        private void validateServices(

                        String projectId,

                        List<AivenServiceDto> services) {

                if (services == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Aiven service list cannot be null");
                }

                Set<String> serviceNames = new HashSet<>();

                for (AivenServiceDto service : services) {

                        validateService(projectId, service);

                        if (!serviceNames.add(service.serviceName())) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Duplicate service in Aiven response");
                        }
                }
        }

        /**
         * Ensure the project exists before a remote operation.
         */
        @Transactional(readOnly = true)
        public void requireProject(

                        String organizationId,

                        String projectId) {

                findProject(
                                organizationId,
                                projectId);
        }

        /**
         * Retrieve a service by its local database ID.
         */
        @Transactional(readOnly = true)
        public AivenServiceEntity findById(Long serviceId) {

                AivenServiceEntity service = serviceRepository.findById(serviceId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Aiven service not found"));

                org.hibernate.Hibernate.initialize(
                                service.getProject());

                return service;
        }

        /**
         * Retrieve credential access details for a service.
         */
        @Transactional(readOnly = true)
        public List<AivenServiceAccessResponse> getServiceAccessDetails(
                        Long serviceId) {

                if (!serviceRepository.existsById(serviceId)) {

                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Aiven service not found");
                }

                return accessRepository
                                .findServiceAccessDetails(serviceId)
                                .stream()
                                .map(AivenServiceAccessResponse::from)
                                .toList();
        }
}