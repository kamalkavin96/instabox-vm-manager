package com.kamalkavin96.backend.mongodb.atlas.account.controller;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.*;

import com.kamalkavin96.backend.mongodb.atlas.account.service.AtlasAccountService;

import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;
import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasPageResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasAccountSyncResult;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(AtlasConstants.API_BASE_PATH + "/accounts")
@Tag(name = "MongoDB Atlas Accounts", description = "Manage MongoDB Atlas credential profiles and resource synchronization")
public class AtlasAccountController {

    private final AtlasAccountService accountService;

    // ==================================================
    // CREATE ACCOUNT
    // ==================================================

    @PostMapping
    @Operation(summary = "Create Atlas account", description = "Validate credentials, save the account and automatically import organizations, projects and clusters")
    public ResponseEntity<AtlasCreateAccountResponse> createAccount(

            @Valid @RequestBody AtlasCreateAccountRequest request) {

        AtlasCreateAccountResponse response = accountService.createAccount(request);

        URI location = URI.create(

                AtlasConstants.API_BASE_PATH

                        + "/accounts/"

                        + response.account().id());

        return ResponseEntity

                .created(location)

                .body(response);
    }

    // ==================================================
    // LIST ACCOUNTS
    // ==================================================

    @GetMapping
    @Operation(summary = "List Atlas accounts")
    public ResponseEntity<AtlasPageResponse<AtlasAccountResponse>> getAccounts(

            @RequestParam(required = false) String search,

            @RequestParam(required = false) AtlasAuthType authType,

            @RequestParam(required = false) AtlasAccountStatus status,

            @RequestParam(required = false) AtlasSyncStatus syncStatus,

            @RequestParam(required = false) Boolean enabled,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "20") int size,

            @RequestParam(defaultValue = "createdAt") String sortBy,

            @RequestParam(defaultValue = "desc") String sortDirection) {

        return ResponseEntity.ok(

                accountService.getAccounts(

                        search,

                        authType,

                        status,

                        syncStatus,

                        enabled,

                        page,

                        size,

                        sortBy,

                        sortDirection));
    }

    // ==================================================
    // GLOBAL ACCOUNT SUMMARY
    // ==================================================

    @GetMapping("/summary")
    @Operation(summary = "Get global Atlas account statistics")
    public ResponseEntity<AtlasAccountSummaryResponse> getSummary() {

        return ResponseEntity.ok(
                accountService.getSummary());
    }

    // ==================================================
    // ACCOUNT DETAILS
    // ==================================================

    @GetMapping("/{id}")
    @Operation(summary = "Get Atlas account details")
    public ResponseEntity<AtlasAccountResponse> getAccount(

            @PathVariable("id") UUID accountId) {

        return ResponseEntity.ok(

                accountService.getAccount(accountId));
    }

    // ==================================================
    // INDIVIDUAL ACCOUNT SUMMARY
    // ==================================================

    @GetMapping("/{id}/summary")
    @Operation(summary = "Get account resource statistics")
    public ResponseEntity<AtlasAccountSummaryResponse> getAccountSummary(

            @PathVariable("id") UUID accountId) {

        return ResponseEntity.ok(

                accountService.getAccountSummary(
                        accountId));
    }

    // ==================================================
    // UPDATE ACCOUNT CONFIGURATION
    // ==================================================

    @PatchMapping("/{id}")
    @Operation(summary = "Update Atlas account configuration")
    public ResponseEntity<AtlasAccountResponse> updateAccount(

            @PathVariable("id") UUID accountId,

            @Valid @RequestBody AtlasUpdateAccountRequest request) {

        return ResponseEntity.ok(

                accountService.updateAccount(

                        accountId,

                        request));
    }

    // ==================================================
    // UPDATE CREDENTIALS
    // ==================================================

    @PutMapping("/{id}/credentials")
    @Operation(summary = "Replace Atlas account credentials", description = "Validate new credentials before replacing existing credentials")
    public ResponseEntity<AtlasAccountResponse> updateCredentials(

            @PathVariable("id") UUID accountId,

            @Valid @RequestBody AtlasUpdateCredentialsRequest request) {

        return ResponseEntity.ok(

                accountService.updateCredentials(

                        accountId,

                        request));
    }

    // ==================================================
    // VALIDATE CREDENTIALS
    // ==================================================

    @PostMapping("/{id}/validate")
    @Operation(summary = "Validate Atlas account credentials")
    public ResponseEntity<AtlasAccountValidationResponse> validateAccount(

            @PathVariable("id") UUID accountId) {

        return ResponseEntity.ok(

                accountService.validateAccount(accountId));
    }

    // ==================================================
    // SYNCHRONIZE ACCOUNT
    // ==================================================

    @PostMapping("/{id}/sync")
    @Operation(summary = "Synchronize complete Atlas account hierarchy")
    public ResponseEntity<AtlasAccountSyncResult> syncAccount(

            @PathVariable("id") UUID accountId) {

        return ResponseEntity.ok(

                accountService.syncAccount(accountId));
    }

    // ==================================================
    // SYNCHRONIZE ALL ACCOUNTS
    // ==================================================

    @PostMapping("/sync")
    @Operation(summary = "Synchronize all enabled Atlas accounts")
    public ResponseEntity<List<AtlasAccountSyncResult>> syncAllAccounts() {

        return ResponseEntity.ok(

                accountService.syncAllAccounts());
    }

    // ==================================================
    // DELETE LOCAL ACCOUNT
    // ==================================================

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete local Atlas account", description = "Delete the local account, organizations, projects, clusters and saved connection profiles. No remote Atlas resources are deleted.")
    public ResponseEntity<AtlasDeleteResponse> deleteAccount(

            @PathVariable("id") UUID accountId) {

        return ResponseEntity.ok(

                accountService.deleteAccount(accountId));
    }
}