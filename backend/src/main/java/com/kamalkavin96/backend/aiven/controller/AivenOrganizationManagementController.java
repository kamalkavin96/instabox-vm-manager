package com.kamalkavin96.backend.aiven.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.aiven.dto.response.AivenOperationResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenOrganizationResponse;
import com.kamalkavin96.backend.aiven.service.AivenDeletionService;
import com.kamalkavin96.backend.aiven.service.AivenOrganizationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/aiven/organizations")
@RequiredArgsConstructor
@Tag(name = "Aiven Organization Management")
public class AivenOrganizationManagementController {

    private final AivenOrganizationService organizationService;

    private final AivenDeletionService deletionService;


    @GetMapping
    @Operation(summary = "Get all organizations")
    public ResponseEntity<List<AivenOrganizationResponse>>
            getAllOrganizations() {

        return ResponseEntity.ok(
                organizationService.getAllOrganizations());

    }


    @GetMapping("/{organizationId}")
    @Operation(summary = "Get organization details")
    public ResponseEntity<AivenOrganizationResponse>
            getOrganization(
                    @PathVariable String organizationId) {

        return ResponseEntity.ok(
                organizationService.getOrganization(organizationId));

    }


    @GetMapping("/count")
    @Operation(summary = "Count organizations")
    public ResponseEntity<Long> countOrganizations() {

        return ResponseEntity.ok(
                organizationService.countOrganizations());

    }


    @DeleteMapping("/{organizationId}")
    @Operation(summary = "Delete organization from local database")
    public ResponseEntity<AivenOperationResponse>
            deleteOrganization(
                    @PathVariable String organizationId) {

        deletionService.deleteOrganization(organizationId);

        return ResponseEntity.ok(
                AivenOperationResponse.success(
                        "DELETE_ORGANIZATION",
                        organizationId,
                        "Organization hierarchy removed from local database"
                )
        );

    }

}