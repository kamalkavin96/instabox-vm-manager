package com.kamalkavin96.backend.aiven.controller.credential;

import com.kamalkavin96.backend.aiven.dto.api.credential.request.AivenCredentialCreateRequest;
import com.kamalkavin96.backend.aiven.dto.api.credential.request.AivenCredentialUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.api.credential.response.AivenCredentialResponse;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialValidationService;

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
@Tag(name = "Aiven Credentials")
@RequestMapping("/api/v1/aiven/credentials")
public class AivenCredentialController {

    private final AivenCredentialService credentialService;
    private final AivenCredentialValidationService validationService;

    @GetMapping
    @Operation(summary = "List Aiven credentials")
    public ResponseEntity<List<AivenCredentialResponse>> getAllCredentials() {

        return ResponseEntity.ok(
                credentialService.getAllCredentials());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get Aiven credential")
    public ResponseEntity<AivenCredentialResponse> getCredential(@PathVariable Long id) {

        return ResponseEntity.ok(
                credentialService.getCredential(id));
    }

    @PostMapping
    @Operation(summary = "Register Aiven credential")
    public ResponseEntity<AivenCredentialResponse> createCredential(
            @Valid @RequestBody AivenCredentialCreateRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        credentialService.createCredential(request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update Aiven credential")
    public ResponseEntity<AivenCredentialResponse> updateCredential(
            @PathVariable Long id,
            @Valid @RequestBody AivenCredentialUpdateRequest request) {

        return ResponseEntity.ok(
                credentialService.updateCredential(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete Aiven credential")
    public ResponseEntity<Void> deleteCredential(
            @PathVariable Long id) {

        credentialService.deleteCredential(id);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/validate")
    @Operation(summary = "Validate Aiven credential")
    public ResponseEntity<AivenCredentialResponse> validateCredential(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                validationService.validateCredential(id));
    }
}