package com.kamalkavin96.backend.mongodb.atlas.project.controller;

import com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectResponse;
import com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectSummaryResponse;

import com.kamalkavin96.backend.mongodb.atlas.project.service.AtlasProjectService;

import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;
import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasPageResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasProjectSyncResult;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(AtlasConstants.API_BASE_PATH + "/projects")
@Tag(

        name = "MongoDB Atlas Projects",

        description = "Manage local MongoDB Atlas projects and resource synchronization")
public class AtlasProjectController {

    private final AtlasProjectService projectService;

    // ==================================================
    // LIST PROJECTS
    // ==================================================

    @GetMapping
    @Operation(summary = "List Atlas projects")
    public ResponseEntity<AtlasPageResponse<AtlasProjectResponse>> getProjects(

            @RequestParam(required = false) UUID accountId,

            @RequestParam(required = false) UUID organizationId,

            @RequestParam(required = false) String search,

            @RequestParam(required = false) AtlasResourceStatus resourceStatus,

            @RequestParam(required = false) AtlasSyncStatus syncStatus,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "20") int size,

            @RequestParam(defaultValue = "createdAt") String sortBy,

            @RequestParam(defaultValue = "desc") String sortDirection) {

        return ResponseEntity.ok(

                projectService.getProjects(

                        accountId,

                        organizationId,

                        search,

                        resourceStatus,

                        syncStatus,

                        page,

                        size,

                        sortBy,

                        sortDirection));
    }

    // ==================================================
    // GLOBAL OR PARENT-SCOPED SUMMARY
    // ==================================================

    @GetMapping("/summary")
    @Operation(summary = "Get global or parent-scoped project statistics")
    public ResponseEntity<AtlasProjectSummaryResponse> getSummary(

            @RequestParam(required = false) UUID accountId,

            @RequestParam(required = false) UUID organizationId) {

        return ResponseEntity.ok(

                projectService.getSummary(

                        accountId,

                        organizationId));
    }

    // ==================================================
    // PROJECT DETAILS
    // ==================================================

    @GetMapping("/{id}")
    @Operation(summary = "Get Atlas project details")
    public ResponseEntity<AtlasProjectResponse> getProject(

            @PathVariable("id") UUID projectId) {

        return ResponseEntity.ok(

                projectService.getProject(projectId));
    }

    // ==================================================
    // PROJECT SUMMARY
    // ==================================================

    @GetMapping("/{id}/summary")
    @Operation(summary = "Get project resource statistics")
    public ResponseEntity<AtlasProjectSummaryResponse> getProjectSummary(

            @PathVariable("id") UUID projectId) {

        return ResponseEntity.ok(

                projectService.getProjectSummary(
                        projectId));
    }

    // ==================================================
    // SYNCHRONIZE PROJECT
    // ==================================================

    @PostMapping("/{id}/sync")
    @Operation(summary = "Synchronize project and its clusters")
    public ResponseEntity<AtlasProjectSyncResult> syncProject(

            @PathVariable("id") UUID projectId) {

        return ResponseEntity.ok(

                projectService.syncProject(projectId));
    }

    // ==================================================
    // SYNCHRONIZE ALL PROJECTS
    // ==================================================

    @PostMapping("/sync")
    @Operation(

            summary = "Synchronize Atlas projects",

            description = "Discover projects under locally known organizations and synchronize their clusters")
    public ResponseEntity<AtlasProjectSyncResult> syncAllProjects(

            @RequestParam(required = false) UUID accountId,

            @RequestParam(required = false) UUID organizationId) {

        return ResponseEntity.ok(

                projectService.syncAllProjects(

                        accountId,

                        organizationId));
    }

    // ==================================================
    // DELETE LOCAL PROJECT
    // ==================================================

    @DeleteMapping("/{id}")
    @Operation(

            summary = "Delete local Atlas project",

            description = "Delete the local project, clusters and saved connection profiles without deleting remote Atlas resources")
    public ResponseEntity<AtlasDeleteResponse> deleteProject(

            @PathVariable("id") UUID projectId) {

        return ResponseEntity.ok(

                projectService.deleteProject(projectId));
    }
}