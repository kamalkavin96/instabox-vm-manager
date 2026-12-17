package com.kamalkavin96.backend.mongodb.atlas.organization.controller;

import com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationResponse;
import com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationSummaryResponse;

import com.kamalkavin96.backend.mongodb.atlas.organization.service.AtlasOrganizationService;

import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;
import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasPageResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasOrganizationSyncResult;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(AtlasConstants.API_BASE_PATH + "/organizations")
@Tag(

        name = "MongoDB Atlas Organizations",

        description = "Manage local MongoDB Atlas organizations and resource synchronization")
public class AtlasOrganizationController {

    private final AtlasOrganizationService organizationService;

    // ==================================================
    // LIST ORGANIZATIONS
    // ==================================================

    @GetMapping
    @Operation(summary = "List Atlas organizations")
    public ResponseEntity<AtlasPageResponse<AtlasOrganizationResponse>> getOrganizations(

            @RequestParam(required = false) UUID accountId,

            @RequestParam(required = false) String search,

            @RequestParam(required = false) AtlasResourceStatus resourceStatus,

            @RequestParam(required = false) AtlasSyncStatus syncStatus,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "20") int size,

            @RequestParam(defaultValue = "createdAt") String sortBy,

            @RequestParam(defaultValue = "desc") String sortDirection) {

        return ResponseEntity.ok(

                organizationService.getOrganizations(

                        accountId,

                        search,

                        resourceStatus,

                        syncStatus,

                        page,

                        size,

                        sortBy,

                        sortDirection));
    }

    // ==================================================
    // GLOBAL OR ACCOUNT-SCOPED SUMMARY
    // ==================================================

    @GetMapping("/summary")
    @Operation(summary = "Get global or account-scoped organization statistics")
    public ResponseEntity<AtlasOrganizationSummaryResponse> getSummary(

            @RequestParam(required = false) UUID accountId) {

        return ResponseEntity.ok(

                organizationService.getSummary(accountId));
    }

    // ==================================================
    // ORGANIZATION DETAILS
    // ==================================================

    @GetMapping("/{id}")
    @Operation(summary = "Get Atlas organization details")
    public ResponseEntity<AtlasOrganizationResponse> getOrganization(

            @PathVariable("id") UUID organizationId) {

        return ResponseEntity.ok(

                organizationService.getOrganization(
                        organizationId));
    }

    // ==================================================
    // ORGANIZATION SUMMARY
    // ==================================================

    @GetMapping("/{id}/summary")
    @Operation(summary = "Get organization resource statistics")
    public ResponseEntity<AtlasOrganizationSummaryResponse> getOrganizationSummary(

            @PathVariable("id") UUID organizationId) {

        return ResponseEntity.ok(

                organizationService.getOrganizationSummary(
                        organizationId));
    }

    // ==================================================
    // SYNCHRONIZE ORGANIZATION
    // ==================================================

    @PostMapping("/{id}/sync")
    @Operation(summary = "Synchronize organization and its descendants")
    public ResponseEntity<AtlasOrganizationSyncResult> syncOrganization(

            @PathVariable("id") UUID organizationId) {

        return ResponseEntity.ok(

                organizationService.syncOrganization(
                        organizationId));
    }

    // ==================================================
    // SYNCHRONIZE ALL ORGANIZATIONS
    // ==================================================

    @PostMapping("/sync")
    @Operation(

            summary = "Synchronize Atlas organizations",

            description = "Discover organizations and synchronize descendants across all enabled accounts or a selected account")
    public ResponseEntity<AtlasOrganizationSyncResult> syncAllOrganizations(

            @RequestParam(required = false) UUID accountId) {

        return ResponseEntity.ok(

                organizationService.syncAllOrganizations(
                        accountId));
    }

    // ==================================================
    // DELETE LOCAL ORGANIZATION
    // ==================================================

    @DeleteMapping("/{id}")
    @Operation(

            summary = "Delete local Atlas organization",

            description = "Delete the local organization, projects, clusters and saved connection profiles without deleting remote Atlas resources")
    public ResponseEntity<AtlasDeleteResponse> deleteOrganization(

            @PathVariable("id") UUID organizationId) {

        return ResponseEntity.ok(

                organizationService.deleteOrganization(
                        organizationId));
    }
}