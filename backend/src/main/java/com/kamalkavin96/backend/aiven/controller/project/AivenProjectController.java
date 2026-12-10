package com.kamalkavin96.backend.aiven.controller.project;

import com.kamalkavin96.backend.aiven.dto.api.project.request.AivenProjectCreateApiRequest;
import com.kamalkavin96.backend.aiven.dto.api.project.request.AivenProjectUpdateApiRequest;
import com.kamalkavin96.backend.aiven.dto.api.project.response.AivenProjectDetailsResponse;

import com.kamalkavin96.backend.aiven.service.project.AivenProjectService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Aiven Projects")
@RequestMapping("/api/v1/aiven")
public class AivenProjectController {

    private final AivenProjectService projectService;

    @GetMapping("/projects")
    @Operation(summary = "List all locally synchronized Aiven projects")
    public ResponseEntity<List<AivenProjectDetailsResponse>> getAllProjects() {

        return ResponseEntity.ok(
                projectService.getAllProjects());
    }

    @GetMapping("/organizations/{organizationId}/projects")
    @Operation(summary = "List locally synchronized organization projects")
    public ResponseEntity<List<AivenProjectDetailsResponse>> getLocalProjects(

            @PathVariable String organizationId) {

        return ResponseEntity.ok(
                projectService.getLocalProjects(
                        organizationId));
    }

    @GetMapping("/organizations/{organizationId}/projects/{projectId}")
    @Operation(summary = "Get locally synchronized project details")
    public ResponseEntity<AivenProjectDetailsResponse> getLocalProject(

            @PathVariable String organizationId,

            @PathVariable String projectId) {

        return ResponseEntity.ok(
                projectService.getLocalProject(
                        organizationId,
                        projectId));
    }

    @GetMapping("/credentials/{credentialId}/organizations/" +
            "{organizationId}/projects/{projectId}")
    @Operation(summary = "Get live Aiven project details")
    public ResponseEntity<AivenProjectDetailsResponse> getProject(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId) {

        return ResponseEntity.ok(
                projectService.getProject(
                        credentialId,
                        organizationId,
                        projectId));
    }

    @PostMapping("/credentials/{credentialId}/organizations/" +
            "{organizationId}/projects")
    @Operation(summary = "Create Aiven project")
    public ResponseEntity<AivenProjectDetailsResponse> createProject(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @Valid @RequestBody AivenProjectCreateApiRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        projectService.createProject(
                                credentialId,
                                organizationId,
                                request));
    }

    @PatchMapping("/credentials/{credentialId}/organizations/" +
            "{organizationId}/projects/{projectId}")
    @Operation(summary = "Update Aiven project")
    public ResponseEntity<AivenProjectDetailsResponse> updateProject(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @Valid @RequestBody AivenProjectUpdateApiRequest request) {

        return ResponseEntity.ok(
                projectService.updateProject(
                        credentialId,
                        organizationId,
                        projectId,
                        request));
    }

    @DeleteMapping("/credentials/{credentialId}/organizations/" +
            "{organizationId}/projects/{projectId}")
    @Operation(summary = "Delete Aiven project")
    public ResponseEntity<Void> deleteProject(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @RequestParam String confirmation) {

        projectService.deleteProject(
                credentialId,
                organizationId,
                projectId,
                confirmation);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/credentials/{credentialId}/organizations/" +
            "{organizationId}/projects/sync")
    @Operation(summary = "Synchronize Aiven organization projects")
    public ResponseEntity<List<AivenProjectDetailsResponse>> syncProjects(

            @PathVariable Long credentialId,

            @PathVariable String organizationId) {

        return ResponseEntity.ok(
                projectService.syncProjects(
                        credentialId,
                        organizationId));
    }
}