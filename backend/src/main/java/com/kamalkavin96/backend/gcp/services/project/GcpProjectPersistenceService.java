package com.kamalkavin96.backend.gcp.services.project;

import com.kamalkavin96.backend.gcp.entity.project.GcpProjectEntity;
import com.kamalkavin96.backend.gcp.repository.project.GcpProjectRepository;
import com.kamalkavin96.backend.gcp.repository.organization.GcpAccountRepository;
import com.kamalkavin96.backend.gcp.mapper.project.GcpProjectMapper;
import com.kamalkavin96.backend.gcp.dto.response.project.GcpProjectResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class GcpProjectPersistenceService {

    private final GcpProjectRepository projectRepository;

    private final GcpAccountRepository accountRepository;

    private final GcpProjectMapper mapper;

    @Transactional
    public int synchronizeProjects(
        Long accountId,
        Long expectedVersion,
        List<JsonNode> projects
    ) {

        validateAccount(accountId, expectedVersion);

        for (JsonNode project : projects) {

            upsert(accountId, project);
        }

        return projects.size();
    }

    @Transactional
    public GcpProjectResponse synchronizeProject(
        Long accountId,
        Long expectedVersion,
        JsonNode project
    ) {

        validateAccount(accountId, expectedVersion);

        return mapper.toResponse(
            upsert(accountId, project)
        );
    }

    private GcpProjectEntity upsert(
        Long accountId,
        JsonNode project
    ) {

        String resourceName = project
            .path("name")
            .asText("");

        if (!resourceName.matches("projects/[0-9]+")) {

            throw new IllegalArgumentException(
                "Invalid GCP project resource name"
            );
        }

        String projectNumber = resourceName
            .substring("projects/".length());

        GcpProjectEntity entity = projectRepository

            .findByAccountIdAndProjectNumber(
                accountId,
                projectNumber
            )

            .orElseGet(GcpProjectEntity::new);

        mapper.updateEntity(
            entity,
            accountId,
            project
        );

        return projectRepository.save(entity);
    }

    private void validateAccount(
        Long accountId,
        Long expectedVersion
    ) {

        var account = accountRepository

            .findByIdForUpdate(accountId)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "GCP account not found"
                )
            );

        if (!Objects.equals(
            account.getVersion(),
            expectedVersion
        )) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Account changed during synchronization"
            );
        }
    }
}