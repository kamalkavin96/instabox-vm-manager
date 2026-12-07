package com.kamalkavin96.backend.gcp.services.project;

import com.kamalkavin96.backend.gcp.client.project.GcpProjectApiClient;

import com.kamalkavin96.backend.gcp.dto.request.project.*;
import com.kamalkavin96.backend.gcp.dto.response.project.GcpProjectResponse;

import com.kamalkavin96.backend.gcp.entity.organization.GcpAccountEntity;

import com.kamalkavin96.backend.gcp.repository.organization.GcpAccountRepository;
import com.kamalkavin96.backend.gcp.repository.project.GcpProjectRepository;

import com.kamalkavin96.backend.gcp.mapper.project.GcpProjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class GcpProjectService {

    private final GcpProjectRepository projectRepository;

    private final GcpAccountRepository accountRepository;

    private final GcpProjectApiClient apiClient;

    private final GcpProjectPersistenceService persistenceService;

    private final GcpProjectMapper mapper;

    // ==============================
    // LOCAL DATABASE OPERATIONS
    // ==============================

    public List<GcpProjectResponse> getProjects() {

        return projectRepository
            .findAllByOrderByDisplayNameAsc()
            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    public GcpProjectResponse getProjectById(Long id) {

        return projectRepository.findById(id)

            .map(mapper::toResponse)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "GCP project not found"
                )
            );
    }

    public List<GcpProjectResponse> getProjectsByAccount(
        Long accountId
    ) {

        findAccount(accountId);

        return projectRepository
            .findByAccountIdOrderByDisplayNameAsc(accountId)
            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    public GcpProjectResponse getProject(
        Long accountId,
        String projectNumber
    ) {

        return projectRepository

            .findByAccountIdAndProjectNumber(
                accountId,
                projectNumber
            )

            .map(mapper::toResponse)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "GCP project not found"
                )
            );
    }

    public List<GcpProjectResponse> getProjectsByParent(
        Long accountId,
        String parent
    ) {

        return projectRepository

            .findByAccountIdAndParentOrderByDisplayNameAsc(
                accountId,
                parent
            )

            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    public List<GcpProjectResponse> getProjectsByState(
        Long accountId,
        String state
    ) {

        return projectRepository

            .findByAccountIdAndStateOrderByDisplayNameAsc(
                accountId,
                state
            )

            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    // ==============================
    // LIVE GOOGLE CLOUD OPERATIONS
    // ==============================

    public JsonNode getProjectDetails(
        Long accountId,
        String projectNumber
    ) {

        return apiClient.getProject(
            accountId,
            projectNumber
        );
    }

    // ==============================
    // SYNCHRONIZATION
    // ==============================

    public int syncProjects(Long accountId) {

        var account = findAccount(accountId);

        List<JsonNode> projects =
            apiClient.searchProjects(accountId);

        return persistenceService.synchronizeProjects(
            accountId,
            account.getVersion(),
            projects
        );
    }

    public int syncProjectsByParent(
        Long accountId,
        String parent
    ) {

        var account = findAccount(accountId);

        List<JsonNode> projects =
            apiClient.listProjects(accountId, parent);

        return persistenceService.synchronizeProjects(
            accountId,
            account.getVersion(),
            projects
        );
    }

    public GcpProjectResponse syncProject(
        Long accountId,
        String projectNumber
    ) {

        var account = findAccount(accountId);

        JsonNode project = apiClient.getProject(
            accountId,
            projectNumber
        );

        return persistenceService.synchronizeProject(
            accountId,
            account.getVersion(),
            project
        );
    }

    public Map<String, Object> syncAllProjects() {

        var accounts =
            accountRepository.findAllByOrderByAccountNameAsc();

        int successful = 0;
        int synchronizedProjects = 0;

        List<Map<String, Object>> failures =
            new ArrayList<>();

        for (var account : accounts) {

            try {

                synchronizedProjects +=
                    syncProjects(account.getId());

                successful++;

            } catch (Exception exception) {

                log.warn(
                    "GCP project sync failed for account {}: {}",
                    account.getId(),
                    exception.getClass().getSimpleName()
                );

                failures.add(
                    Map.of(
                        "accountId", account.getId(),
                        "accountName", account.getAccountName(),
                        "message", "Project synchronization failed"
                    )
                );
            }
        }

        String status;

        if (accounts.isEmpty()) {

            status = "EMPTY";

        } else if (failures.isEmpty()) {

            status = "SUCCESS";

        } else if (successful == 0) {

            status = "FAILED";

        } else {

            status = "PARTIAL_SUCCESS";
        }

        return Map.of(

            "status", status,

            "totalAccounts", accounts.size(),

            "successfulAccounts", successful,

            "failedAccounts", failures.size(),

            "synchronizedProjects", synchronizedProjects,

            "failures", failures
        );
    }

    // ==============================
    // CREATE PROJECT
    // ==============================

    public JsonNode createProject(
        Long accountId,
        GcpProjectCreateRequest request
    ) {

        findAccount(accountId);

        Map<String, Object> body =
            new LinkedHashMap<>();

        body.put(
            "projectId",
            request.projectId()
        );

        body.put(
            "displayName",
            request.displayName()
        );

        if (request.parent() != null) {

            body.put("parent", request.parent());
        }

        if (request.labels() != null) {

            body.put("labels", request.labels());
        }

        return apiClient.createProject(
            accountId,
            body
        );
    }

    // ==============================
    // UPDATE PROJECT
    // ==============================

    public JsonNode updateProject(
        Long accountId,
        String projectNumber,
        GcpProjectUpdateRequest request
    ) {

        Map<String, Object> body =
            new LinkedHashMap<>();

        List<String> fields =
            new ArrayList<>();

        if (request.displayName() != null) {

            body.put(
                "displayName",
                request.displayName()
            );

            fields.add("displayName");
        }

        if (request.labels() != null) {

            body.put(
                "labels",
                request.labels()
            );

            fields.add("labels");
        }

        if (request.etag() != null) {

            body.put("etag", request.etag());
        }

        if (fields.isEmpty()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "No project fields to update"
            );
        }

        return apiClient.updateProject(

            accountId,

            projectNumber,

            body,

            String.join(",", fields)
        );
    }

    // ==============================
    // DELETE PROJECT
    // ==============================

    public JsonNode deleteProject(
        Long accountId,
        String projectNumber,
        String confirmation
    ) {

        JsonNode project = apiClient.getProject(
            accountId,
            projectNumber
        );

        String projectId = project
            .path("projectId")
            .asText("");

        if (
            projectId.isBlank() ||
            !projectId.equals(confirmation)
        ) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Project ID confirmation does not match"
            );
        }

        return apiClient.deleteProject(
            accountId,
            projectNumber
        );
    }

    // ==============================
    // RESTORE PROJECT
    // ==============================

    public JsonNode undeleteProject(
        Long accountId,
        String projectNumber
    ) {

        return apiClient.undeleteProject(
            accountId,
            projectNumber
        );
    }

    // ==============================
    // MOVE PROJECT
    // ==============================

    public JsonNode moveProject(
        Long accountId,
        String projectNumber,
        GcpProjectMoveRequest request
    ) {

        return apiClient.moveProject(
            accountId,
            projectNumber,
            request.destinationParent()
        );
    }

    // ==============================
    // IAM
    // ==============================

    public JsonNode getIamPolicy(
        Long accountId,
        String projectNumber
    ) {

        return apiClient.getIamPolicy(
            accountId,
            projectNumber
        );
    }

    public JsonNode testIamPermissions(
        Long accountId,
        String projectNumber,
        List<String> permissions
    ) {

        return apiClient.testIamPermissions(
            accountId,
            projectNumber,
            permissions
        );
    }

    // ==============================
    // OPERATIONS
    // ==============================

    public JsonNode getOperation(
        Long accountId,
        String operationName
    ) {

        return apiClient.getOperation(
            accountId,
            operationName
        );
    }

    private GcpAccountEntity findAccount(
        Long accountId
    ) {

        return accountRepository.findById(accountId)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "GCP account not found"
                )
            );
    }
}