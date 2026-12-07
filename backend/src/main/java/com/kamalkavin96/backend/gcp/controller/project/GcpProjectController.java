package com.kamalkavin96.backend.gcp.controller.project;

import com.kamalkavin96.backend.gcp.dto.request.project.*;
import com.kamalkavin96.backend.gcp.dto.request.organization.GcpPermissionRequest;
import com.kamalkavin96.backend.gcp.dto.response.project.GcpProjectResponse;
import com.kamalkavin96.backend.gcp.services.project.GcpProjectService;

import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/gcp/projects")
@Tag(name = "GCP Projects")
public class GcpProjectController {

    private final GcpProjectService service;

    @GetMapping
    public List<GcpProjectResponse> getProjects() {

        return service.getProjects();
    }

    @GetMapping("/id/{id}")
    public GcpProjectResponse getProjectById(
        @PathVariable Long id
    ) {

        return service.getProjectById(id);
    }

    @GetMapping("/account/{accountId}")
    public List<GcpProjectResponse> getProjectsByAccount(
        @PathVariable Long accountId
    ) {

        return service.getProjectsByAccount(accountId);
    }

    @GetMapping("/account/{accountId}/organization/{organizationId}")
    public List<GcpProjectResponse> getProjectsByOrganization(

        @PathVariable Long accountId,

        @PathVariable String organizationId
    ) {

        return service.getProjectsByParent(
            accountId,
            "organizations/" + organizationId
        );
    }

    @GetMapping("/account/{accountId}/folder/{folderId}")
    public List<GcpProjectResponse> getProjectsByFolder(

        @PathVariable Long accountId,

        @PathVariable String folderId
    ) {

        return service.getProjectsByParent(
            accountId,
            "folders/" + folderId
        );
    }

    @GetMapping("/account/{accountId}/state/{state}")
    public List<GcpProjectResponse> getProjectsByState(

        @PathVariable Long accountId,

        @PathVariable String state
    ) {

        return service.getProjectsByState(
            accountId,
            state
        );
    }

    @GetMapping("/account/{accountId}/{projectNumber}")
    public GcpProjectResponse getProject(

        @PathVariable Long accountId,

        @PathVariable String projectNumber
    ) {

        return service.getProject(
            accountId,
            projectNumber
        );
    }

    @GetMapping("/account/{accountId}/{projectNumber}/details")
    public JsonNode getProjectDetails(

        @PathVariable Long accountId,

        @PathVariable String projectNumber
    ) {

        return service.getProjectDetails(
            accountId,
            projectNumber
        );
    }

    @PostMapping("/sync-all")
    public Map<String, Object> syncAllProjects() {

        return service.syncAllProjects();
    }

    @PostMapping("/account/{accountId}/sync")
    public Map<String, Object> syncProjects(
        @PathVariable Long accountId
    ) {

        return Map.of(

            "status", "SUCCESS",

            "synchronizedProjects",
            service.syncProjects(accountId)
        );
    }

    @PostMapping("/account/{accountId}/sync-parent")
    public Map<String, Object> syncProjectsByParent(

        @PathVariable Long accountId,

        @RequestParam String parent
    ) {

        return Map.of(

            "status", "SUCCESS",

            "synchronizedProjects",

            service.syncProjectsByParent(
                accountId,
                parent
            )
        );
    }

    @PostMapping("/account/{accountId}/{projectNumber}/sync")
    public GcpProjectResponse syncProject(

        @PathVariable Long accountId,

        @PathVariable String projectNumber
    ) {

        return service.syncProject(
            accountId,
            projectNumber
        );
    }

    @PostMapping("/account/{accountId}")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode createProject(

        @PathVariable Long accountId,

        @Valid @RequestBody GcpProjectCreateRequest request
    ) {

        return service.createProject(
            accountId,
            request
        );
    }

    @PatchMapping("/account/{accountId}/{projectNumber}")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode updateProject(

        @PathVariable Long accountId,

        @PathVariable String projectNumber,

        @Valid @RequestBody GcpProjectUpdateRequest request
    ) {

        return service.updateProject(
            accountId,
            projectNumber,
            request
        );
    }

    @DeleteMapping("/account/{accountId}/{projectNumber}")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode deleteProject(

        @PathVariable Long accountId,

        @PathVariable String projectNumber,

        @RequestParam String confirmation
    ) {

        return service.deleteProject(
            accountId,
            projectNumber,
            confirmation
        );
    }

    @PostMapping("/account/{accountId}/{projectNumber}/undelete")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode undeleteProject(

        @PathVariable Long accountId,

        @PathVariable String projectNumber
    ) {

        return service.undeleteProject(
            accountId,
            projectNumber
        );
    }

    @PostMapping("/account/{accountId}/{projectNumber}/move")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode moveProject(

        @PathVariable Long accountId,

        @PathVariable String projectNumber,

        @Valid @RequestBody GcpProjectMoveRequest request
    ) {

        return service.moveProject(
            accountId,
            projectNumber,
            request
        );
    }

    @GetMapping("/account/{accountId}/{projectNumber}/iam-policy")
    public JsonNode getIamPolicy(

        @PathVariable Long accountId,

        @PathVariable String projectNumber
    ) {

        return service.getIamPolicy(
            accountId,
            projectNumber
        );
    }

    @PostMapping("/account/{accountId}/{projectNumber}/permissions/test")
    public JsonNode testIamPermissions(

        @PathVariable Long accountId,

        @PathVariable String projectNumber,

        @Valid @RequestBody GcpPermissionRequest request
    ) {

        return service.testIamPermissions(
            accountId,
            projectNumber,
            request.permissions()
        );
    }

    @GetMapping("/account/{accountId}/operations")
    public JsonNode getOperation(

        @PathVariable Long accountId,

        @RequestParam String operationName
    ) {

        return service.getOperation(
            accountId,
            operationName
        );
    }
}