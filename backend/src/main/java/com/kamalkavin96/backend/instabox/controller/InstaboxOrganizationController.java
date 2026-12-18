package com.kamalkavin96.backend.instabox.controller;

import com.kamalkavin96.backend.instabox.dto.request.orginization.InstaboxOrganizationCreateRequest;
import com.kamalkavin96.backend.instabox.dto.request.orginization.InstaboxOrganizationNameCreateRequest;
import com.kamalkavin96.backend.instabox.dto.response.orginization.InstaboxOrginizationResponse;
import com.kamalkavin96.backend.instabox.services.InstaboxOrganizationService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/instabox/organizations")
@RequiredArgsConstructor
public class InstaboxOrganizationController {
    private final InstaboxOrganizationService service;

    @PostMapping
    public ResponseEntity<InstaboxOrginizationResponse> createOrginization(
            @Valid
            @RequestBody
            InstaboxOrganizationCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createOrginization(request));
    }

    @GetMapping
    public ResponseEntity<List<InstaboxOrginizationResponse>> getAllOrginization() {
        return ResponseEntity.ok(service.getAllOrginizations());
    }

    @GetMapping("/org/{organizationId}")
    public ResponseEntity<InstaboxOrginizationResponse> getOrginizationByOrginizationId(
            @PathVariable
            String organizationId
    ) {
        return ResponseEntity.ok(service.getOrginizationByOrginizationId(organizationId));
    }

    @PutMapping("/name/{organizationId}")
    public ResponseEntity<InstaboxOrginizationResponse> updateOrginizationById(
            @PathVariable
            String organizationId,
            @Valid
            @RequestBody
            InstaboxOrganizationNameCreateRequest request
    ) {
        return ResponseEntity.ok(service.updateOrginizationById(organizationId, request));
    }

    @DeleteMapping("/{organizationId}")
    public ResponseEntity<Void> deleteOrginizationByOrginizationId(
            @PathVariable
            String organizationId
    ) {
        service.deleteOrginizationByOrginizationId(organizationId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sync-all")
    public ResponseEntity<List<InstaboxOrginizationResponse>> syncAllOrganizations() {
        return ResponseEntity.ok(service.syncAllOrganizations());
    }

    @PostMapping("/{organizationId}/sync-all")
    public ResponseEntity<InstaboxOrginizationResponse> syncOrganization(
            @PathVariable
            String organizationId
    ) {
        return ResponseEntity.ok(service.syncOrganization(organizationId));
    }
}
