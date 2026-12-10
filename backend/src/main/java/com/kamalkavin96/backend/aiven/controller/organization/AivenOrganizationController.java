package com.kamalkavin96.backend.aiven.controller.organization;

import com.kamalkavin96.backend.aiven.dto.api.organization.request.AivenOrganizationRequest;
import com.kamalkavin96.backend.aiven.dto.api.organization.response.AivenOrganizationDetailsResponse;
import com.kamalkavin96.backend.aiven.dto.api.organization.response.AivenOrganizationAccessResponse;

import com.kamalkavin96.backend.aiven.service.organization.AivenOrganizationService;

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
@Tag(name = "Aiven Organizations")
@RequestMapping("/api/v1/aiven")
public class AivenOrganizationController {

        private final AivenOrganizationService organizationService;

        @GetMapping("/organizations")
        @Operation(summary = "List locally synchronized Aiven organizations")
        public ResponseEntity<List<AivenOrganizationDetailsResponse>> getAllOrganizations() {

                return ResponseEntity.ok(
                                organizationService.getAllOrganizations());
        }

        @GetMapping("/credentials/{credentialId}/organizations")
        @Operation(summary = "Fetch live Aiven organizations")
        public ResponseEntity<List<AivenOrganizationDetailsResponse>> getOrganizations(

                        @PathVariable Long credentialId) {

                return ResponseEntity.ok(
                                organizationService.getOrganizations(
                                                credentialId));
        }

        @GetMapping("/credentials/{credentialId}/organizations/{organizationId}")
        @Operation(summary = "Get live Aiven organization details")
        public ResponseEntity<AivenOrganizationDetailsResponse> getOrganization(

                        @PathVariable Long credentialId,

                        @PathVariable String organizationId) {

                return ResponseEntity.ok(
                                organizationService.getOrganization(
                                                credentialId,
                                                organizationId));
        }

        @PostMapping("/credentials/{credentialId}/organizations")
        @Operation(summary = "Create Aiven organization")
        public ResponseEntity<AivenOrganizationDetailsResponse> createOrganization(

                        @PathVariable Long credentialId,

                        @Valid @RequestBody AivenOrganizationRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(
                                                organizationService.createOrganization(
                                                                credentialId,
                                                                request));
        }

        @PatchMapping("/credentials/{credentialId}/organizations/{organizationId}")
        @Operation(summary = "Update Aiven organization")
        public ResponseEntity<AivenOrganizationDetailsResponse> updateOrganization(

                        @PathVariable Long credentialId,

                        @PathVariable String organizationId,

                        @Valid @RequestBody AivenOrganizationRequest request) {

                return ResponseEntity.ok(
                                organizationService.updateOrganization(
                                                credentialId,
                                                organizationId,
                                                request));
        }

        @PostMapping("/credentials/{credentialId}/organizations/sync")
        @Operation(summary = "Synchronize Aiven organizations")
        public ResponseEntity<List<AivenOrganizationDetailsResponse>> syncOrganizations(

                        @PathVariable Long credentialId) {

                return ResponseEntity.ok(
                                organizationService.syncOrganizations(
                                                credentialId));
        }

        @GetMapping("/organizations/{organizationId}/access")
        @Operation(summary = "List synchronized organization credential access")
        public ResponseEntity<List<AivenOrganizationAccessResponse>> getOrganizationAccessDetails(

                        @PathVariable String organizationId) {

                return ResponseEntity.ok(
                                organizationService.getOrganizationAccessDetails(
                                                organizationId));
        }
}