package com.kamalkavin96.backend.aiven.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.response.AivenProjectResponse;
import com.kamalkavin96.backend.aiven.entity.AivenProjectEntity;
import com.kamalkavin96.backend.aiven.entity.AivenOrganizationEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenProjectRepository;
import com.kamalkavin96.backend.aiven.repository.AivenOrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AivenProjectService {

    private final AivenProjectRepository projectRepository;
    private final AivenOrganizationRepository organizationRepository;


    // GET ALL PROJECTS

    public List<AivenProjectResponse> getAllProjects() {

        Map<String, String> organizationNames =
                getOrganizationNames();

        return projectRepository
                .findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(project -> toResponse(
                        project,
                        organizationNames.get(project.getOrganizationId())
                ))
                .toList();
    }


    // GET PARTICULAR PROJECT

    public AivenProjectResponse getProject(String projectId) {

        AivenProjectEntity project = projectRepository
                .findByProjectId(projectId)
                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.PROJECT_NOT_FOUND));

        String organizationName = organizationRepository
                .findByOrganizationId(project.getOrganizationId())
                .map(AivenOrganizationEntity::getOrganizationName)
                .orElse(null);

        return toResponse(project, organizationName);
    }


    // GET PROJECTS BY ORGANIZATION

    public List<AivenProjectResponse> getProjectsByOrganization(
            String organizationId) {

        AivenOrganizationEntity organization =
                organizationRepository
                        .findByOrganizationId(organizationId)
                        .orElseThrow(() -> new AivenException(
                                AivenErrorCode.ORGANIZATION_NOT_FOUND));

        return projectRepository
                .findAllByOrganizationId(organizationId)
                .stream()
                .map(project -> toResponse(
                        project,
                        organization.getOrganizationName()
                ))
                .toList();
    }


    // COUNT PROJECTS

    public long countProjects() {

        return projectRepository.count();
    }


    // ORGANIZATION NAME LOOKUP

    private Map<String, String> getOrganizationNames() {

        return organizationRepository
                .findAll()
                .stream()
                .filter(organization ->
                        organization.getOrganizationName() != null)
                .collect(Collectors.toMap(
                        AivenOrganizationEntity::getOrganizationId,
                        AivenOrganizationEntity::getOrganizationName
                ));
    }


    // ENTITY TO RESPONSE

    private AivenProjectResponse toResponse(
            AivenProjectEntity entity,
            String organizationName) {

        return new AivenProjectResponse(

                entity.getId(),
                entity.getProjectId(),
                entity.getOrganizationId(),
                organizationName,
                entity.getAccountId(),
                entity.getBillingGroupId(),
                entity.getParentId(),
                entity.getBasePort(),

                entity.getTags(),
                entity.getTechEmails(),
                entity.getEndOfLifeExtension(),

                entity.getSyncedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}