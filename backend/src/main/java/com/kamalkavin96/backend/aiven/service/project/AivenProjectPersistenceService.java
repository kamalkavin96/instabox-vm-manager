package com.kamalkavin96.backend.aiven.service.project;

import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;
import com.kamalkavin96.backend.aiven.entity.project.AivenProjectAccessEntity;

import com.kamalkavin96.backend.aiven.mapper.project.AivenProjectMapper;

import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.repository.project.AivenProjectRepository;
import com.kamalkavin96.backend.aiven.repository.project.AivenProjectAccessRepository;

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
public class AivenProjectPersistenceService {

    private final AivenProjectRepository projectRepository;

    private final AivenProjectAccessRepository accessRepository;

    private final AivenCredentialRepository credentialRepository;

    private final AivenProjectMapper projectMapper;

    @Transactional(readOnly = true)
    public List<AivenProjectEntity> findAll() {

        return projectRepository
                .findAllByOrderByOrganizationIdAscProjectIdAsc();
    }

    @Transactional(readOnly = true)
    public AivenProjectEntity findProject(

            String organizationId,

            String projectId) {

        return projectRepository
                .findByOrganizationIdAndProjectId(
                        organizationId,
                        projectId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aiven project not found"));
    }

    @Transactional(readOnly = true)
    public List<AivenProjectEntity> findByOrganizationId(
            String organizationId) {

        return projectRepository
                .findByOrganizationIdOrderByProjectIdAsc(
                        organizationId);
    }

    @Transactional(readOnly = true)
    public List<AivenProjectEntity> findByCredentialId(
            Long credentialId) {

        return accessRepository
                .findAccessibleProjects(credentialId)
                .stream()
                .map(AivenProjectAccessEntity::getProject)
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean hasAccess(

            Long credentialId,

            String organizationId,

            String projectId) {

        return accessRepository
                .existsByCredential_IdAndProject_OrganizationIdAndProject_ProjectIdAndAccessibleTrue(
                        credentialId,
                        organizationId,
                        projectId);
    }

    @Transactional
    public AivenProjectEntity saveProject(

            Long credentialId,

            Long expectedVersion,

            String organizationId,

            AivenProjectDto dto,

            boolean fullDetails) {

        validateProject(organizationId, dto);

        AivenCredentialEntity credential = findCredential(
                credentialId,
                expectedVersion);

        Instant now = Instant.now();

        AivenProjectEntity project = projectRepository
                .findByOrganizationIdAndProjectId(
                        organizationId,
                        dto.projectId())
                .orElseGet(AivenProjectEntity::new);

        projectMapper.updateProject(
                dto,
                project,
                organizationId,
                now,
                fullDetails);

        project = projectRepository.save(project);

        AivenProjectAccessEntity access = accessRepository
                .findProjectAccess(
                        credentialId,
                        organizationId,
                        dto.projectId())
                .orElseGet(AivenProjectAccessEntity::new);

        access.setCredential(credential);

        access.setProject(project);

        projectMapper.updateAccess(access, now);

        accessRepository.save(access);

        return project;
    }

    @Transactional
    public List<AivenProjectEntity> syncProjects(

            Long credentialId,

            Long expectedVersion,

            String organizationId,

            List<AivenProjectDto> projects) {

        validateProjects(organizationId, projects);

        AivenCredentialEntity credential = findCredential(
                credentialId,
                expectedVersion);

        Instant now = Instant.now();

        Set<String> projectIds = projects.stream()
                .map(AivenProjectDto::projectId)
                .collect(Collectors.toSet());

        Map<String, AivenProjectEntity> existingProjects = projectIds.isEmpty()
                ? new HashMap<>()
                : projectRepository
                        .findByOrganizationIdAndProjectIdIn(
                                organizationId,
                                projectIds)
                        .stream()
                        .collect(Collectors.toMap(
                                AivenProjectEntity::getProjectId,
                                Function.identity()));

        Map<String, AivenProjectAccessEntity> existingAccess = accessRepository
                .findAllByCredentialAndOrganization(
                        credentialId,
                        organizationId)
                .stream()
                .collect(Collectors.toMap(
                        access -> access.getProject()
                                .getProjectId(),
                        Function.identity()));

        List<AivenProjectEntity> projectsToSave = new ArrayList<>();

        for (AivenProjectDto dto : projects) {

            AivenProjectEntity project = existingProjects.get(dto.projectId());

            if (project == null) {

                project = new AivenProjectEntity();
            }

            projectMapper.updateProject(
                    dto,
                    project,
                    organizationId,
                    now,
                    false);

            projectsToSave.add(project);
        }

        List<AivenProjectEntity> savedProjects = projectRepository.saveAll(projectsToSave);

        Map<String, AivenProjectEntity> savedProjectMap = savedProjects.stream()
                .collect(Collectors.toMap(
                        AivenProjectEntity::getProjectId,
                        Function.identity()));

        List<AivenProjectAccessEntity> accessToSave = new ArrayList<>();

        for (AivenProjectDto dto : projects) {

            AivenProjectAccessEntity access = existingAccess.get(dto.projectId());

            if (access == null) {

                access = new AivenProjectAccessEntity();
            }

            access.setCredential(credential);

            access.setProject(
                    savedProjectMap.get(dto.projectId()));

            projectMapper.updateAccess(access, now);

            accessToSave.add(access);
        }

        accessRepository.saveAll(accessToSave);

        /*
         * Preserve undiscovered project mappings because
         * the upstream list may be filtered or incomplete.
         */

        credential.setLastSyncedAt(now);

        return savedProjects;
    }

    @Transactional
    public AivenProjectEntity saveUpdatedProject(

            Long credentialId,

            Long expectedVersion,

            String organizationId,

            String previousProjectId,

            AivenProjectDto dto) {

        validateProject(organizationId, dto);

        if (Objects.equals(
                previousProjectId,
                dto.projectId())) {

            return saveProject(
                    credentialId,
                    expectedVersion,
                    organizationId,
                    dto,
                    false);
        }

        AivenCredentialEntity credential = findCredential(
                credentialId,
                expectedVersion);

        Instant now = Instant.now();

        AivenProjectEntity previousProject = projectRepository
                .findByOrganizationIdAndProjectId(
                        organizationId,
                        previousProjectId)
                .orElse(null);

        AivenProjectEntity renamedProject = projectRepository
                .findByOrganizationIdAndProjectId(
                        organizationId,
                        dto.projectId())
                .orElse(null);

        if (previousProject != null &&
                renamedProject != null &&
                !Objects.equals(
                        previousProject.getId(),
                        renamedProject.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Renamed project conflicts with an existing local project");
        }

        AivenProjectEntity project = previousProject != null
                ? previousProject
                : renamedProject != null
                        ? renamedProject
                        : new AivenProjectEntity();

        projectMapper.updateProject(
                dto,
                project,
                organizationId,
                now,
                false);

        project.setDetailsFetched(false);

        project.setDetailsSyncedAt(null);

        project = projectRepository.saveAndFlush(project);

        AivenProjectAccessEntity access = accessRepository
                .findProjectAccess(
                        credentialId,
                        organizationId,
                        dto.projectId())
                .orElseGet(AivenProjectAccessEntity::new);

        access.setCredential(credential);

        access.setProject(project);

        projectMapper.updateAccess(access, now);

        accessRepository.save(access);

        return project;
    }

    @Transactional
    public void deleteProject(

            Long credentialId,

            Long expectedVersion,

            String organizationId,

            String projectId) {

        findCredential(
                credentialId,
                expectedVersion);

        projectRepository
                .findByOrganizationIdAndProjectId(
                        organizationId,
                        projectId)
                .ifPresent(projectRepository::delete);
    }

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

    private void validateProject(

            String organizationId,

            AivenProjectDto project) {

        if (project == null ||
                project.projectId() == null ||
                project.projectId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid project data received from Aiven");
        }

        if (project.organizationId() != null &&
                !Objects.equals(
                        organizationId,
                        project.organizationId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Project organization does not match the requested organization");
        }
    }

    private void validateProjects(

            String organizationId,

            List<AivenProjectDto> projects) {

        if (projects == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Aiven project list cannot be null");
        }

        Set<String> projectIds = new HashSet<>();

        for (AivenProjectDto project : projects) {

            validateProject(
                    organizationId,
                    project);

            if (!projectIds.add(project.projectId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Duplicate project in Aiven response");
            }
        }
    }
}