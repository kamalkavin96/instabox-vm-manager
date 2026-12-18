package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.constant.AivenSyncStatus;
import com.kamalkavin96.backend.aiven.dto.response.AivenBulkSyncResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenSyncResponse;
import com.kamalkavin96.backend.aiven.service.AivenSynchronizationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/aiven")
@RequiredArgsConstructor
@Tag(
    name = "Aiven Synchronization",
    description = "Aiven resource synchronization operations"
)
public class AivenSynchronizationController {
    private final AivenSynchronizationService synchronizationService;

    // =========================================================
    // SYNC ALL ACCOUNTS
    // =========================================================
    @PostMapping("/accounts/sync")
    @Operation(
            summary = "Synchronize all registered accounts",
            description =
                    """
                    Synchronizes all accounts, organizations,
                    projects and services.

                    Each account is processed independently.
                    Individual failures do not stop remaining
                    account synchronization.
                    """)
    public ResponseEntity<AivenBulkSyncResponse> syncAllAccounts() {
        AivenBulkSyncResponse response = synchronizationService.syncAllAccounts();
        return ResponseEntity.status(resolveHttpStatus(response.status())).body(response);
    }

    // =========================================================
    // SYNC PARTICULAR ACCOUNT
    // =========================================================
    @PostMapping("/accounts/{userId}/sync")
    @Operation(
            summary = "Synchronize particular account",
            description =
                    """
                    Updates the selected account and all its
                    organizations, projects and services.
                    """)
    public ResponseEntity<AivenSyncResponse> syncAccount(
            @PathVariable
            String userId
    ) {
        AivenSyncResponse response = synchronizationService.syncAccount(userId);
        return toResponse(response);
    }

    // =========================================================
    // SYNC PARTICULAR ORGANIZATION
    // =========================================================
    @PostMapping("/organizations/{organizationId}/sync")
    @Operation(
            summary = "Synchronize particular organization",
            description =
                    """
                    Updates the organization and its projects
                    and services.

                    If userId is not provided, an available
                    registered account is selected automatically.
                    """)
    public ResponseEntity<AivenSyncResponse> syncOrganization(
            @PathVariable
            String organizationId,
            @Parameter(description = "Optional Aiven account user ID")
            @RequestParam(required = false)
            String userId
    ) {
        AivenSyncResponse response;
        if (StringUtils.hasText(userId)) {
            response = synchronizationService.syncOrganization(userId, organizationId);
        } else {
            response = synchronizationService.syncOrganization(organizationId);
        }
        return toResponse(response);
    }

    // =========================================================
    // SYNC PARTICULAR PROJECT
    // =========================================================
    @PostMapping("/projects/{projectId}/sync")
    @Operation(
            summary = "Synchronize particular project",
            description =
                    """
                    Updates the project and its services.

                    If userId is not provided, an available
                    registered account is selected automatically.
                    """)
    public ResponseEntity<AivenSyncResponse> syncProject(
            @PathVariable
            String projectId,
            @Parameter(description = "Optional Aiven account user ID")
            @RequestParam(required = false)
            String userId
    ) {
        AivenSyncResponse response;
        if (StringUtils.hasText(userId)) {
            response = synchronizationService.syncProject(userId, projectId);
        } else {
            response = synchronizationService.syncProject(projectId);
        }
        return toResponse(response);
    }

    // =========================================================
    // RESPONSE HANDLING
    // =========================================================
    private ResponseEntity<AivenSyncResponse> toResponse(AivenSyncResponse response) {
        return ResponseEntity.status(resolveHttpStatus(response.status())).body(response);
    }

    private HttpStatus resolveHttpStatus(AivenSyncStatus status) {
        return switch (status) {
            case SUCCESS -> HttpStatus.OK;
            case PARTIAL_SUCCESS -> HttpStatus.OK;
            case FAILED -> HttpStatus.INTERNAL_SERVER_ERROR;
        };
    }
}
