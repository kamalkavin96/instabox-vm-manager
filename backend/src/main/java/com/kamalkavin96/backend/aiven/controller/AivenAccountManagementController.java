package com.kamalkavin96.backend.aiven.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.kamalkavin96.backend.aiven.service.AivenAccountService;

import com.kamalkavin96.backend.aiven.dto.request.AivenAddAccountRequest;

import com.kamalkavin96.backend.aiven.dto.request.AivenUpdateTokenRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenAccountOrganizationResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenAccountSummaryResponse;

import com.kamalkavin96.backend.aiven.dto.response.AivenOperationResponse;

import com.kamalkavin96.backend.aiven.dto.sync.AivenPersistenceResult;
import com.kamalkavin96.backend.aiven.repository.AivenAccountOrganizationRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/aiven/accounts")
@RequiredArgsConstructor
@Tag(name = "Aiven Accounts", description = "Aiven account management operations")
public class AivenAccountManagementController {

        private final AivenAccountService accountService;
        private final AivenAccountOrganizationRepository accountOrganizationRepository;

        // =========================================================
        // ADD ACCOUNT
        // =========================================================

        @PostMapping
        @Operation(summary = "Register Aiven account", description = """
                        Registers or updates an Aiven account and
                        synchronizes its organizations, projects
                        and services.
                        """)
        public ResponseEntity<AivenPersistenceResult> addAccount(
                        @Valid @RequestBody AivenAddAccountRequest request) {

                return ResponseEntity.ok(
                                accountService.addAccount(
                                                request.getApiToken()));
        }

        // =========================================================
        // GET ALL ACCOUNTS
        // =========================================================

        @GetMapping
        @Operation(summary = "Get all registered Aiven accounts")
        public ResponseEntity<List<AivenAccountSummaryResponse>> getAllAccounts() {

                return ResponseEntity.ok(
                                accountService.getAllAccounts());
        }

        // =========================================================
        // GET ACCOUNT BY USER ID
        // =========================================================

        @GetMapping("/{userId}")
        @Operation(summary = "Get account by Aiven user ID")
        public ResponseEntity<AivenAccountSummaryResponse> getAccount(
                        @PathVariable String userId) {

                return ResponseEntity.ok(
                                accountService.getAccount(userId));
        }

        // =========================================================
        // GET ACCOUNT BY DATABASE UUID
        // =========================================================

        @GetMapping("/id/{id}")
        @Operation(summary = "Get account by database UUID")
        public ResponseEntity<AivenAccountSummaryResponse> getAccountById(
                        @PathVariable UUID id) {

                return ResponseEntity.ok(
                                accountService.getAccountById(id));
        }

        // =========================================================
        // COUNT ACCOUNTS
        // =========================================================

        @GetMapping("/count")
        @Operation(summary = "Count registered Aiven accounts")
        public ResponseEntity<Long> countAccounts() {

                return ResponseEntity.ok(
                                accountService.countAccounts());
        }

        // =========================================================
        // UPDATE ACCOUNT TOKEN
        // =========================================================

        @PutMapping("/{userId}/token")
        @Operation(summary = "Update account API token", description = """
                        Validates the new API token, verifies the
                        account identity and synchronizes the
                        account hierarchy.
                        """)
        public ResponseEntity<AivenPersistenceResult> updateAccountToken(
                        @PathVariable String userId,
                        @Valid @RequestBody AivenUpdateTokenRequest request) {

                return ResponseEntity.ok(
                                accountService.updateAccountToken(
                                                userId,
                                                request.getApiToken()));
        }

        // =========================================================
        // DELETE ACCOUNT
        // =========================================================

        @DeleteMapping("/{userId}")
        @Operation(summary = "Delete locally registered account", description = """
                        Removes the local account and its exclusively
                        associated organizations, projects and services.
                        Shared organizations are preserved.
                        Does not delete resources from Aiven Cloud.
                        """)
        public ResponseEntity<AivenOperationResponse> deleteAccount(
                        @PathVariable String userId) {

                accountService.deleteAccount(userId);

                return ResponseEntity.ok(
                                AivenOperationResponse.success(
                                                "DELETE_ACCOUNT",
                                                userId,
                                                "Account removed from local database"));
        }

        public record AccountOrganizationMapping(
                        String userId,
                        String organizationId) {
        }

        @GetMapping("/organization-mappings")
        @Operation(summary = "Get account organization mappings")
        public ResponseEntity<List<AccountOrganizationMapping>> getOrganizationMappings() {
                return ResponseEntity.ok(
                                accountOrganizationRepository.findAll()
                                                .stream()
                                                .map(entity -> new AccountOrganizationMapping(
                                                                entity.getUserId(),
                                                                entity.getOrganizationId()))
                                                .toList());
        }

        // =========================================================
        // GET ACCOUNT ORGANIZATIONS
        // =========================================================

        @GetMapping("/{userId}/organizations")
        @Operation(summary = "Get organizations associated with an Aiven account", description = """
                        Returns all locally synchronized organizations
                        associated with the specified Aiven account.
                        Does not make external API calls to Aiven Cloud.
                        """)
        public ResponseEntity<List<AivenAccountOrganizationResponse>> getAccountOrganizations(

                        @PathVariable String userId

        ) {

                return ResponseEntity.ok(

                                accountService.getAccountOrganizations(userId)

                );

        }
}