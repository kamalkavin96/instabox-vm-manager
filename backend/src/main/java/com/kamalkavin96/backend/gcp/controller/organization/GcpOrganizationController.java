package com.kamalkavin96.backend.gcp.controller.organization;

import com.kamalkavin96.backend.gcp.dto.request.organization.GcpAccountRequest;
import com.kamalkavin96.backend.gcp.dto.request.organization.GcpPermissionRequest;
import com.kamalkavin96.backend.gcp.dto.response.organization.GcpAccountResponse;
import com.kamalkavin96.backend.gcp.dto.response.organization.GcpOrganizationResponse;
import com.kamalkavin96.backend.gcp.services.organization.GcpOrganizationService;

import io.swagger.v3.oas.annotations.Operation;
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
@RequestMapping("/api/v1/gcp/organizations")
@Tag(name = "GCP Organization Management")
public class GcpOrganizationController {
    private final GcpOrganizationService service;

    @PostMapping("/accounts")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register GCP service account")
    public GcpAccountResponse registerAccount(
            @Valid
            @RequestBody
            GcpAccountRequest request
    ) {
        return service.registerAccount(request);
    }

    @PostMapping("/accounts/verify")
    @Operation(summary = "Verify GCP credentials")
    public Map<String, Object> verifyCredentials(
            @Valid
            @RequestBody
            GcpAccountRequest request
    ) {
        return service.verifyCredentials(request);
    }

    @GetMapping("/accounts")
    @Operation(summary = "Get registered GCP accounts")
    public List<GcpAccountResponse> getAccounts() {
        return service.getAccounts();
    }

    @GetMapping("/accounts/{accountId}")
    public GcpAccountResponse getAccount(
            @PathVariable
            Long accountId
    ) {
        return service.getAccount(accountId);
    }

    @PutMapping("/accounts/{accountId}")
    public GcpAccountResponse updateAccount(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            GcpAccountRequest request
    ) {
        return service.updateAccount(accountId, request);
    }

    @DeleteMapping("/accounts/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(
            @PathVariable
            Long accountId
    ) {
        service.deleteAccount(accountId);
    }

    @GetMapping
    @Operation(summary = "Get all synchronized organizations")
    public List<GcpOrganizationResponse> getOrganizations() {
        return service.getOrganizations();
    }

    @GetMapping("/id/{id}")
    public GcpOrganizationResponse getById(
            @PathVariable
            Long id
    ) {
        return service.getOrganizationById(id);
    }

    @GetMapping("/account/{accountId}")
    public List<GcpOrganizationResponse> getByAccount(
            @PathVariable
            Long accountId
    ) {
        return service.getOrganizationsByAccount(accountId);
    }

    @GetMapping("/account/{accountId}/{organizationId}")
    public GcpOrganizationResponse getOrganization(
            @PathVariable
            Long accountId,
            @PathVariable
            String organizationId
    ) {
        return service.getOrganization(accountId, organizationId);
    }

    @GetMapping("/account/{accountId}/{organizationId}/details")
    public JsonNode getDetails(
            @PathVariable
            Long accountId,
            @PathVariable
            String organizationId
    ) {
        return service.getOrganizationDetails(accountId, organizationId);
    }

    @PostMapping("/sync-all")
    @Operation(summary = "Synchronize all GCP organizations")
    public Map<String, Object> syncAll() {
        return service.syncAllOrganizations();
    }

    @PostMapping("/account/{accountId}/sync")
    public Map<String, Object> syncAccount(
            @PathVariable
            Long accountId
    ) {
        return Map.of("status", "SUCCESS", "synchronizedOrganizations", service.syncOrganizations(accountId));
    }

    @PostMapping("/account/{accountId}/{organizationId}/sync")
    public GcpOrganizationResponse syncOrganization(
            @PathVariable
            Long accountId,
            @PathVariable
            String organizationId
    ) {
        return service.syncOrganization(accountId, organizationId);
    }

    @GetMapping("/account/{accountId}/{organizationId}/iam-policy")
    public JsonNode getIamPolicy(
            @PathVariable
            Long accountId,
            @PathVariable
            String organizationId
    ) {
        return service.getIamPolicy(accountId, organizationId);
    }

    @PostMapping("/account/{accountId}/{organizationId}/permissions/test")
    public JsonNode testPermissions(
            @PathVariable
            Long accountId,
            @PathVariable
            String organizationId,
            @Valid
            @RequestBody
            GcpPermissionRequest request
    ) {
        return service.testIamPermissions(accountId, organizationId, request.permissions());
    }
}
