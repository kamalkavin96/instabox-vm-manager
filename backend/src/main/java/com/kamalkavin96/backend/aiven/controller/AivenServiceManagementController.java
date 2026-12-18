package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.dto.request.AivenServicePowerRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenOperationResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenServicePowerResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenServiceResponse;

import com.kamalkavin96.backend.aiven.service.AivenDeletionService;
import com.kamalkavin96.backend.aiven.service.AivenServiceLifecycleService;
import com.kamalkavin96.backend.aiven.service.AivenServiceQueryService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/aiven")
@RequiredArgsConstructor
@Tag(name = "Aiven Service Management")
public class AivenServiceManagementController {

    private final AivenServiceQueryService serviceQueryService;
    private final AivenDeletionService deletionService;
    private final AivenServiceLifecycleService lifecycleService;

    // ==================================================
    // GET ALL SERVICES
    // ==================================================

    @GetMapping("/services")
    @Operation(summary = "Get all services")
    public ResponseEntity<List<AivenServiceResponse>> getAllServices() {
        return ResponseEntity.ok(
                serviceQueryService.getAllServices());
    }

    // ==================================================
    // COUNT SERVICES
    // ==================================================

    @GetMapping("/services/count")
    @Operation(summary = "Count services")
    public ResponseEntity<Long> countServices() {
        return ResponseEntity.ok(
                serviceQueryService.countServices());
    }

    // ==================================================
    // GET PROJECT SERVICES
    // ==================================================

    @GetMapping("/projects/{projectId}/services")
    @Operation(summary = "Get services by project")
    public ResponseEntity<List<AivenServiceResponse>> getServicesByProject(
            @PathVariable String projectId) {
        return ResponseEntity.ok(
                serviceQueryService.getServicesByProject(projectId));
    }

    // ==================================================
    // GET ORGANIZATION SERVICES
    // ==================================================

    @GetMapping("/organizations/{organizationId}/services")
    @Operation(summary = "Get services by organization")
    public ResponseEntity<List<AivenServiceResponse>> getServicesByOrganization(
            @PathVariable String organizationId) {
        return ResponseEntity.ok(
                serviceQueryService.getServicesByOrganization(
                        organizationId));
    }

    // ==================================================
    // GET SERVICE DETAILS
    // ==================================================

    @GetMapping("/projects/{projectId}/services/{serviceName}")
    @Operation(summary = "Get service details")
    public ResponseEntity<AivenServiceResponse> getService(
            @PathVariable String projectId,
            @PathVariable String serviceName) {
        return ResponseEntity.ok(
                serviceQueryService.getService(
                        projectId,
                        serviceName));
    }

    // ==================================================
    // GET LIVE POWER STATUS
    // ==================================================

    @GetMapping("/projects/{projectId}/services/{serviceName}/power-status")
    @Operation(summary = "Get live service power status", description = "Retrieve the current service state directly from "
            + "Aiven using a configured account.")
    public ResponseEntity<AivenServicePowerResponse> getPowerStatus(
            @PathVariable String projectId,
            @PathVariable String serviceName,
            @RequestParam String userId) {
        AivenServicePowerResponse response = lifecycleService.getPowerStatus(
                projectId,
                serviceName,
                userId);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    // ==================================================
    // POWER ON SERVICE
    // ==================================================

    @PostMapping("/projects/{projectId}/services/{serviceName}/power-on")
    @Operation(summary = "Power on Aiven service", description = "Request Aiven to power on the service. "
            + "Returns HTTP 202 if startup is not complete.")
    public ResponseEntity<AivenServicePowerResponse> powerOnService(
            @PathVariable String projectId,
            @PathVariable String serviceName,
            @Valid @RequestBody AivenServicePowerRequest request) {
        AivenServicePowerResponse response = lifecycleService.powerOn(
                projectId,
                serviceName,
                request);

        return buildLifecycleResponse(response);
    }

    // ==================================================
    // POWER OFF SERVICE
    // ==================================================

    @PostMapping("/projects/{projectId}/services/{serviceName}/power-off")
    @Operation(summary = "Power off Aiven service", description = "Power off the service in Aiven. "
            + "Explicit data-loss confirmation is required. "
            + "This operation is not equivalent to VM suspension.")
    public ResponseEntity<AivenServicePowerResponse> powerOffService(
            @PathVariable String projectId,
            @PathVariable String serviceName,
            @Valid @RequestBody AivenServicePowerRequest request) {
        AivenServicePowerResponse response = lifecycleService.powerOff(
                projectId,
                serviceName,
                request);

        return buildLifecycleResponse(response);
    }

    // ==================================================
    // DELETE LOCAL SERVICE
    // ==================================================

    @DeleteMapping("/projects/{projectId}/services/{serviceName}")
    @Operation(summary = "Delete service from local database")
    public ResponseEntity<AivenOperationResponse> deleteService(
            @PathVariable String projectId,
            @PathVariable String serviceName) {
        deletionService.deleteService(
                projectId,
                serviceName);

        return ResponseEntity.ok(
                AivenOperationResponse.success(
                        "DELETE_SERVICE",
                        projectId + "/" + serviceName,
                        "Service removed from local database"));
    }

    // ==================================================
    // BUILD LIFECYCLE HTTP RESPONSE
    // ==================================================

    private ResponseEntity<AivenServicePowerResponse> buildLifecycleResponse(
            AivenServicePowerResponse response) {
        HttpStatus status = response.completed()
                ? HttpStatus.OK
                : HttpStatus.ACCEPTED;

        return ResponseEntity.status(status)
                .cacheControl(CacheControl.noStore())
                .body(response);
    }
}