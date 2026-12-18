package com.kamalkavin96.backend.tailscale.controller;

import com.kamalkavin96.backend.tailscale.dto.request.authkey.TailscaleAuthKeyCreateRequest;
import com.kamalkavin96.backend.tailscale.dto.response.authkey.*;
import com.kamalkavin96.backend.tailscale.services.TailscaleAuthKeyService;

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
@RequiredArgsConstructor
@RequestMapping("/api/v1/tailscale/auth-keys")
@Tag(name = "Tailscale Auth Keys")
public class TailscaleAuthKeyController {
    private final TailscaleAuthKeyService service;

    @GetMapping
    @Operation(summary = "List all synchronized auth keys")
    public List<TailscaleAuthKeyResponse> getAllKeys() {
        return service.getAllKeys();
    }

    @GetMapping("/id/{id}")
    @Operation(summary = "Get auth key by database ID")
    public TailscaleAuthKeyResponse getById(
            @PathVariable
            Long id
    ) {
        return service.getKeyById(id);
    }

    @GetMapping("/account/{accountId}")
    @Operation(summary = "List auth keys by account")
    public List<TailscaleAuthKeyResponse> getByAccount(
            @PathVariable
            Long accountId
    ) {
        return service.getKeysByAccount(accountId);
    }

    @GetMapping("/account/{accountId}/{keyId}")
    @Operation(summary = "Get synchronized auth key metadata")
    public TailscaleAuthKeyResponse getKey(
            @PathVariable
            Long accountId,
            @PathVariable
            String keyId
    ) {
        return service.getKey(accountId, keyId);
    }

    @GetMapping("/account/{accountId}/{keyId}/details")
    @Operation(summary = "Get live auth key metadata")
    public TailscaleAuthKeyResponse getDetails(
            @PathVariable
            Long accountId,
            @PathVariable
            String keyId
    ) {
        return service.getLiveDetails(accountId, keyId);
    }

    @PostMapping("/account/{accountId}")
    @Operation(summary = "Generate auth key with one-time secret")
    public ResponseEntity<TailscaleAuthKeyCreatedResponse> createKey(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            TailscaleAuthKeyCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(service.createKey(accountId, request));
    }

    @PostMapping("/sync-all")
    @Operation(summary = "Synchronize auth keys across all accounts")
    public TailscaleAuthKeySyncResponse syncAll() {
        return service.syncAllKeys();
    }

    @PostMapping("/account/{accountId}/sync")
    @Operation(summary = "Synchronize account auth keys")
    public int syncAccount(
            @PathVariable
            Long accountId
    ) {
        return service.syncKeys(accountId);
    }

    @PostMapping("/account/{accountId}/{keyId}/sync")
    @Operation(summary = "Synchronize individual auth key")
    public TailscaleAuthKeyResponse syncKey(
            @PathVariable
            Long accountId,
            @PathVariable
            String keyId
    ) {
        return service.syncKey(accountId, keyId);
    }

    @DeleteMapping("/account/{accountId}/{keyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Revoke auth key")
    public void revokeKey(
            @PathVariable
            Long accountId,
            @PathVariable
            String keyId
    ) {
        service.revokeKey(accountId, keyId);
    }
}
