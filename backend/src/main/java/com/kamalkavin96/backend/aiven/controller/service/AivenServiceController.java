package com.kamalkavin96.backend.aiven.controller.service;

import com.kamalkavin96.backend.aiven.dto.api.service.request.AivenServiceLocalSettingsRequest;
import com.kamalkavin96.backend.aiven.dto.api.service.response.AivenServiceAccessResponse;
import com.kamalkavin96.backend.aiven.dto.api.service.response.AivenServiceDetailsResponse;

import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceUpdateRequest;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.service.AivenServiceService;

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
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven Services", description = "Common Aiven service management")
public class AivenServiceController {

    private static final String PROJECT_SERVICES = "/organizations/{organizationId}/projects/{projectId}/services";

    private static final String LIVE_SERVICES = "/credentials/{credentialId}" + PROJECT_SERVICES;

    private static final String LIVE_SERVICE_DETAILS = LIVE_SERVICES + "/{serviceName}";

    private final AivenServiceService serviceService;

    @GetMapping("/services")
    @Operation(summary = "List locally stored services")
    public ResponseEntity<List<AivenServiceDetailsResponse>> getAllServices(

            @RequestParam(required = false) String serviceType) {

        return ResponseEntity.ok(
                serviceService.getAllServices(serviceType));
    }

    @GetMapping("/services/{serviceId}")
    @Operation(summary = "Get locally stored service")
    public ResponseEntity<AivenServiceDetailsResponse> getLocalService(

            @PathVariable Long serviceId) {

        return ResponseEntity.ok(
                serviceService.getLocalService(serviceId));
    }

    @GetMapping(PROJECT_SERVICES)
    @Operation(summary = "List locally stored project services")
    public ResponseEntity<List<AivenServiceDetailsResponse>> getProjectServices(

            @PathVariable String organizationId,

            @PathVariable String projectId) {

        return ResponseEntity.ok(
                serviceService.getProjectServices(
                        organizationId,
                        projectId));
    }

    @GetMapping("/organizations/{organizationId}/services")
    @Operation(summary = "List organization services")
    public ResponseEntity<List<AivenServiceDetailsResponse>> getOrganizationServices(

            @PathVariable String organizationId) {

        return ResponseEntity.ok(
                serviceService.getOrganizationServices(
                        organizationId));
    }

    @GetMapping("/credentials/{credentialId}/services")
    @Operation(summary = "List previously discovered credential services")
    public ResponseEntity<List<AivenServiceDetailsResponse>> getCredentialServices(

            @PathVariable Long credentialId) {

        return ResponseEntity.ok(
                serviceService.getCredentialServices(
                        credentialId));
    }

    @GetMapping("/services/{serviceId}/access")
    @Operation(summary = "Get service credential access details")
    public ResponseEntity<List<AivenServiceAccessResponse>> getServiceAccessDetails(

            @PathVariable Long serviceId) {

        return ResponseEntity.ok(
                serviceService.getServiceAccessDetails(
                        serviceId));
    }

    @GetMapping(LIVE_SERVICE_DETAILS)
    @Operation(summary = "Get live service details")
    public ResponseEntity<AivenServiceDetailsResponse> getService(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @PathVariable String serviceName) {

        return ResponseEntity.ok(
                serviceService.getService(
                        credentialId,
                        organizationId,
                        projectId,
                        serviceName));
    }

    @PostMapping(LIVE_SERVICES + "/sync")
    @Operation(summary = "Synchronize project services")
    public ResponseEntity<List<AivenServiceDetailsResponse>> syncServices(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId) {

        return ResponseEntity.ok(
                serviceService.syncServices(
                        credentialId,
                        organizationId,
                        projectId));
    }

    @PostMapping(LIVE_SERVICES)
    @Operation(summary = "Create an Aiven service")
    public ResponseEntity<AivenServiceDetailsResponse> createService(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @Valid @RequestBody AivenServiceCreateRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        serviceService.createService(
                                credentialId,
                                organizationId,
                                projectId,
                                request));
    }

    @PatchMapping(LIVE_SERVICE_DETAILS)
    @Operation(summary = "Update service configuration")
    public ResponseEntity<AivenServiceDetailsResponse> updateService(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @PathVariable String serviceName,

            @Valid @RequestBody AivenServiceUpdateRequest request) {

        return ResponseEntity.ok(
                serviceService.updateService(
                        credentialId,
                        organizationId,
                        projectId,
                        serviceName,
                        request));
    }

    @PostMapping(LIVE_SERVICE_DETAILS + "/power-on")
    @Operation(summary = "Power on a service")
    public ResponseEntity<AivenServiceDetailsResponse> powerOnService(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @PathVariable String serviceName) {

        return ResponseEntity.ok(
                serviceService.powerOnService(
                        credentialId,
                        organizationId,
                        projectId,
                        serviceName));
    }

    @PostMapping(LIVE_SERVICE_DETAILS + "/power-off")
    @Operation(summary = "Power off a service")
    public ResponseEntity<AivenServiceDetailsResponse> powerOffService(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @PathVariable String serviceName,

            @RequestParam String confirmation) {

        return ResponseEntity.ok(
                serviceService.powerOffService(
                        credentialId,
                        organizationId,
                        projectId,
                        serviceName,
                        confirmation));
    }

    @DeleteMapping(LIVE_SERVICE_DETAILS)
    @Operation(summary = "Permanently delete a service")
    public ResponseEntity<AivenMessageResponse> deleteService(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @PathVariable String serviceName,

            @RequestParam String confirmation) {

        return ResponseEntity.ok(
                serviceService.deleteService(
                        credentialId,
                        organizationId,
                        projectId,
                        serviceName,
                        confirmation));
    }

    @PatchMapping(PROJECT_SERVICES + "/{serviceName}/settings")
    @Operation(summary = "Update local service settings")
    public ResponseEntity<AivenServiceDetailsResponse> updateLocalSettings(

            @PathVariable String organizationId,

            @PathVariable String projectId,

            @PathVariable String serviceName,

            @Valid @RequestBody AivenServiceLocalSettingsRequest request) {

        return ResponseEntity.ok(
                serviceService.updateLocalSettings(
                        organizationId,
                        projectId,
                        serviceName,
                        request));
    }
}