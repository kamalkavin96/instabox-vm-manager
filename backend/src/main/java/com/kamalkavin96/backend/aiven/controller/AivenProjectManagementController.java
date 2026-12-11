package com.kamalkavin96.backend.aiven.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.aiven.dto.response.AivenProjectResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenOperationResponse;
import com.kamalkavin96.backend.aiven.service.AivenProjectService;
import com.kamalkavin96.backend.aiven.service.AivenDeletionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/aiven/projects")
@RequiredArgsConstructor
@Tag(name = "Aiven Project Management")
public class AivenProjectManagementController {

    private final AivenProjectService projectService;
    private final AivenDeletionService deletionService;


    @GetMapping
    @Operation(summary = "Get all projects")
    public ResponseEntity<List<AivenProjectResponse>>
            getAllProjects() {

        return ResponseEntity.ok(
                projectService.getAllProjects());
    }


    @GetMapping("/{projectId}")
    @Operation(summary = "Get project details")
    public ResponseEntity<AivenProjectResponse> getProject(
            @PathVariable String projectId) {

        return ResponseEntity.ok(
                projectService.getProject(projectId));
    }


    @GetMapping("/organization/{organizationId}")
    @Operation(summary = "Get projects by organization")
    public ResponseEntity<List<AivenProjectResponse>>
            getProjectsByOrganization(
                    @PathVariable String organizationId) {

        return ResponseEntity.ok(
                projectService.getProjectsByOrganization(
                        organizationId));
    }


    @GetMapping("/count")
    @Operation(summary = "Count projects")
    public ResponseEntity<Long> countProjects() {

        return ResponseEntity.ok(
                projectService.countProjects());
    }


    @DeleteMapping("/{projectId}")
    @Operation(summary = "Delete project from local database")
    public ResponseEntity<AivenOperationResponse> deleteProject(
            @PathVariable String projectId) {

        deletionService.deleteProject(projectId);

        return ResponseEntity.ok(
                AivenOperationResponse.success(
                        "DELETE_PROJECT",
                        projectId,
                        "Project hierarchy removed from local database"
                )
        );
    }
}