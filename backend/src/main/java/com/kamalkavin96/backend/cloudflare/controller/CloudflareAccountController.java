package com.kamalkavin96.backend.cloudflare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.cloudflare.dto.request.account.CloudflareAccountDiscoverRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.account.CloudflareAccountRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.account.CloudflareAccountUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponseDto;
import com.kamalkavin96.backend.cloudflare.services.CloudflareAccountService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/accounts")
public class CloudflareAccountController {

    private final CloudflareAccountService
            cloudflareAccountService;

    // --------------------------------------------------
    // Discover accounts
    // --------------------------------------------------

    @PostMapping("/discover")
    public ResponseEntity<List<CloudflareAccountResponseDto>>
            discoverAccounts(
                    @Valid
                    @RequestBody
                    CloudflareAccountDiscoverRequest request
            ) {
        return ResponseEntity.ok(
                cloudflareAccountService.discoverAccounts(request.apiToken())
        );
    }

    // --------------------------------------------------
    // Create account
    // --------------------------------------------------

    @PostMapping
    public ResponseEntity<CloudflareAccountResponse>
            createAccount(
                    @Valid
                    @RequestBody
                    CloudflareAccountRequest request

            ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        cloudflareAccountService.createAccount(
                                request.accountId(),
                                request.apiToken()
                        )
                );
    }

    // --------------------------------------------------
    // Update account
    // --------------------------------------------------

    @PutMapping("/{accountId}")
    public ResponseEntity<CloudflareAccountResponse>
            updateAccount(
                    @PathVariable String accountId,
                    @Valid
                    @RequestBody
                    CloudflareAccountUpdateRequest request

            ) {

        return ResponseEntity.ok(
                cloudflareAccountService.updateAccount(accountId, request.apiToken())
        );
    }

    // --------------------------------------------------
    // Get all accounts
    // --------------------------------------------------

    @GetMapping
    public ResponseEntity<List<CloudflareAccountResponse>>
            getAllAccounts() {
        return ResponseEntity.ok(cloudflareAccountService.getAllAccounts());
    }

    // --------------------------------------------------
    // Get account by database ID
    // --------------------------------------------------

    @GetMapping("/id/{id}")
    public ResponseEntity<CloudflareAccountResponse>
            getAccountById(
                    @PathVariable Long id
            ) {

        return ResponseEntity.ok(cloudflareAccountService.getAccountById(id));
    }

    // --------------------------------------------------
    // Get account by Cloudflare account ID
    // --------------------------------------------------

    @GetMapping("/{accountId}")
    public ResponseEntity<CloudflareAccountResponse>
            getAccountByAccountId(
                    @PathVariable String accountId
            ) {

        return ResponseEntity.ok(cloudflareAccountService.getAccountByAccountId(accountId));
    }

    // --------------------------------------------------
    // Get stored raw account details
    // --------------------------------------------------

    @GetMapping("/{accountId}/details")
    public ResponseEntity<Map<String, Object>>
            getAccountDetails(@PathVariable String accountId
            ) {

        return ResponseEntity.ok(cloudflareAccountService.getAccountDetails(accountId));
    }

    // --------------------------------------------------
    // Synchronize account
    // --------------------------------------------------

    @PostMapping("/{accountId}/sync")
    public ResponseEntity<CloudflareAccountResponse>
            syncAccount(
                    @PathVariable String accountId
            ) {
        return ResponseEntity.ok(cloudflareAccountService.syncAccount(accountId));
    }

    // --------------------------------------------------
    // Delete account
    // --------------------------------------------------

    @DeleteMapping("/{accountId}")
    public ResponseEntity<Void> deleteAccount(
            @PathVariable String accountId
    ) {
        cloudflareAccountService.deleteAccount(accountId);
        return ResponseEntity.noContent().build();
    }

    // --------------------------------------------------
    // Verify user-owned token
    // --------------------------------------------------

    @GetMapping("/{accountId}/tokens/user/verify")
    public ResponseEntity<JsonNode> verifyUserToken(
            @PathVariable String accountId
    ) {

        return ResponseEntity.ok(cloudflareAccountService.verifyUserToken(accountId));
    }

    // --------------------------------------------------
    // Verify account-owned token
    // --------------------------------------------------

    @GetMapping("/{accountId}/tokens/account/verify")
    public ResponseEntity<JsonNode> verifyAccountToken(
            @PathVariable String accountId
    ) {

        return ResponseEntity.ok(cloudflareAccountService.verifyAccountToken(accountId));
    }

    // --------------------------------------------------
    // Get account members
    // --------------------------------------------------

    @GetMapping("/{accountId}/members")
    public ResponseEntity<JsonNode> getAccountMembers(
            @PathVariable String accountId
    ) {

        return ResponseEntity.ok(cloudflareAccountService.getAccountMembers(accountId));
    }

    // --------------------------------------------------
    // Get account roles
    // --------------------------------------------------

    @GetMapping("/{accountId}/roles")
    public ResponseEntity<JsonNode> getAccountRoles(
            @PathVariable String accountId
    ) {

        return ResponseEntity.ok(cloudflareAccountService.getAccountRoles(accountId));
    }

    // --------------------------------------------------
    // Get account subscriptions
    // --------------------------------------------------

    @GetMapping("/{accountId}/subscriptions")
    public ResponseEntity<JsonNode> getAccountSubscriptions(
            @PathVariable String accountId
    ) {
        return ResponseEntity.ok(cloudflareAccountService.getAccountSubscriptions(accountId));
    }
}