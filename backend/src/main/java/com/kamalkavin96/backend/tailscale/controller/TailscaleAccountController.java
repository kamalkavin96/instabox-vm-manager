package com.kamalkavin96.backend.tailscale.controller;

import com.kamalkavin96.backend.tailscale.dto.request.TailscaleAccountRequest;
import com.kamalkavin96.backend.tailscale.dto.response.*;
import com.kamalkavin96.backend.tailscale.services.TailscaleAccountService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/tailscale/accounts")
@Tag(name = "Tailscale Accounts")
public class TailscaleAccountController {
    private final TailscaleAccountService accountService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register Tailscale account")
    public TailscaleAccountResponse createAccount(
            @Valid
            @RequestBody
            TailscaleAccountRequest request
    ) {
        return accountService.createAccount(request);
    }

    @GetMapping
    @Operation(summary = "List registered Tailscale accounts")
    public List<TailscaleAccountResponse> getAllAccounts() {
        return accountService.getAllAccounts();
    }

    @GetMapping("/{accountId}")
    @Operation(summary = "Get Tailscale account")
    public TailscaleAccountResponse getAccount(
            @PathVariable
            Long accountId
    ) {
        return accountService.getAccount(accountId);
    }

    @GetMapping("/tailnet/{tailnet}")
    @Operation(summary = "Get account by Tailnet")
    public TailscaleAccountResponse getByTailnet(
            @PathVariable
            String tailnet
    ) {
        return accountService.getAccountByTailnet(tailnet);
    }

    @PutMapping("/{accountId}")
    @Operation(summary = "Replace account credentials")
    public TailscaleAccountResponse updateAccount(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            TailscaleAccountRequest request
    ) {
        return accountService.updateAccount(accountId, request);
    }

    @PostMapping("/verify")
    @Operation(summary = "Verify new credentials")
    public TailscaleVerificationResponse verifyCredentials(
            @Valid
            @RequestBody
            TailscaleAccountRequest request
    ) {
        return accountService.verifyNewCredentials(request);
    }

    @PostMapping("/{accountId}/verify")
    @Operation(summary = "Verify registered credentials")
    public TailscaleVerificationResponse verifyAccount(
            @PathVariable
            Long accountId
    ) {
        return accountService.verifyAccount(accountId);
    }

    @PostMapping("/{accountId}/sync")
    @Operation(summary = "Synchronize selected account")
    public TailscaleAccountResponse syncAccount(
            @PathVariable
            Long accountId
    ) {
        return accountService.syncAccount(accountId);
    }

    @PostMapping("/sync-all")
    @Operation(summary = "Synchronize all registered accounts")
    public TailscaleSyncResponse syncAllAccounts() {
        return accountService.syncAllAccounts();
    }

    @DeleteMapping("/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove local account registration")
    public void deleteAccount(
            @PathVariable
            Long accountId
    ) {
        accountService.deleteAccount(accountId);
    }
}
