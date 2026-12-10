package com.kamalkavin96.backend.aiven.controller.account;

import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAuthenticationRequest;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAuthenticationDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;
import com.kamalkavin96.backend.aiven.service.account.AivenAccountAuthenticationService;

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
@Tag(name = "Aiven Account Authentication")
@RequestMapping("/api/v1/aiven/credentials/{credentialId}" +
        "/accounts/{accountId}/authentication")
public class AivenAccountAuthenticationController {

    private final AivenAccountAuthenticationService service;

    @GetMapping
    @Operation(summary = "List authentication methods")
    public ResponseEntity<List<AivenAuthenticationDto>> getAuthenticationMethods(

            @PathVariable Long credentialId,
            @PathVariable String accountId) {

        return ResponseEntity.ok(
                service.getAuthenticationMethods(
                        credentialId,
                        accountId));
    }

    @GetMapping("/{methodId}")
    @Operation(summary = "Get authentication method")
    public ResponseEntity<AivenAuthenticationDto> getAuthenticationMethod(

            @PathVariable Long credentialId,
            @PathVariable String accountId,
            @PathVariable String methodId) {

        return ResponseEntity.ok(
                service.getAuthenticationMethod(
                        credentialId,
                        accountId,
                        methodId));
    }

    @PostMapping
    @Operation(summary = "Create authentication method")
    public ResponseEntity<AivenAuthenticationDto> createAuthenticationMethod(

            @PathVariable Long credentialId,
            @PathVariable String accountId,
            @Valid @RequestBody AivenAuthenticationRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        service.createAuthenticationMethod(
                                credentialId,
                                accountId,
                                request));
    }

    @PutMapping("/{methodId}")
    @Operation(summary = "Update authentication method")
    public ResponseEntity<AivenAuthenticationDto> updateAuthenticationMethod(

            @PathVariable Long credentialId,
            @PathVariable String accountId,
            @PathVariable String methodId,
            @Valid @RequestBody AivenAuthenticationRequest request) {

        return ResponseEntity.ok(
                service.updateAuthenticationMethod(
                        credentialId,
                        accountId,
                        methodId,
                        request));
    }

    @DeleteMapping("/{methodId}")
    @Operation(summary = "Delete authentication method")
    public ResponseEntity<AivenMessageResponse> deleteAuthenticationMethod(

            @PathVariable Long credentialId,
            @PathVariable String accountId,
            @PathVariable String methodId) {

        return ResponseEntity.ok(
                service.deleteAuthenticationMethod(
                        credentialId,
                        accountId,
                        methodId));
    }
}