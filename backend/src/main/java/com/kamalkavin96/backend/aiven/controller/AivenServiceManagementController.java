package com.kamalkavin96.backend.aiven.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.aiven.dto.response.AivenServiceResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenOperationResponse;
import com.kamalkavin96.backend.aiven.service.AivenServiceQueryService;
import com.kamalkavin96.backend.aiven.service.AivenDeletionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/aiven")
@RequiredArgsConstructor
@Tag(name = "Aiven Service Management")
public class AivenServiceManagementController {

    private final AivenServiceQueryService serviceQueryService;
    private final AivenDeletionService deletionService;


    @GetMapping("/services")
    @Operation(summary = "Get all services")
    public ResponseEntity<List<AivenServiceResponse>>
            getAllServices() {

        return ResponseEntity.ok(
                serviceQueryService.getAllServices());
    }


    @GetMapping("/services/count")
    @Operation(summary = "Count services")
    public ResponseEntity<Long> countServices() {

        return ResponseEntity.ok(
                serviceQueryService.countServices());
    }


    @GetMapping("/projects/{projectId}/services")
    @Operation(summary = "Get services by project")
    public ResponseEntity<List<AivenServiceResponse>>
            getServicesByProject(
                    @PathVariable String projectId) {

        return ResponseEntity.ok(
                serviceQueryService.getServicesByProject(projectId));
    }


    @GetMapping("/organizations/{organizationId}/services")
    @Operation(summary = "Get services by organization")
    public ResponseEntity<List<AivenServiceResponse>>
            getServicesByOrganization(
                    @PathVariable String organizationId) {

        return ResponseEntity.ok(
                serviceQueryService
                        .getServicesByOrganization(organizationId));
    }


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


    @DeleteMapping("/projects/{projectId}/services/{serviceName}")
    @Operation(summary = "Delete service from local database")
    public ResponseEntity<AivenOperationResponse> deleteService(
            @PathVariable String projectId,
            @PathVariable String serviceName) {

        deletionService.deleteService(projectId, serviceName);

        return ResponseEntity.ok(
                AivenOperationResponse.success(
                        "DELETE_SERVICE",
                        projectId + "/" + serviceName,
                        "Service removed from local database"
                )
        );
    }
}