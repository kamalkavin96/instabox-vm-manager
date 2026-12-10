package com.kamalkavin96.backend.aiven.controller.organization;

import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;

import com.kamalkavin96.backend.aiven.service.organization.AivenOrganizationProjectService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Aiven Organization Projects")
@RequestMapping("/api/v1/aiven/credentials/{credentialId}" +
        "/organizations/{organizationId}/projects")
public class AivenOrganizationProjectController {

    private final AivenOrganizationProjectService service;

    @GetMapping
    @Operation(summary = "List projects under an Aiven organization")
    public ResponseEntity<List<AivenProjectDto>> getProjects(

            @PathVariable Long credentialId,

            @PathVariable String organizationId,

            @RequestParam(required = false) String billingGroupId) {

        return ResponseEntity.ok(
                service.getProjects(
                        credentialId,
                        organizationId,
                        billingGroupId));
    }
}