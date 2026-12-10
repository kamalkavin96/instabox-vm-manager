package com.kamalkavin96.backend.aiven.controller.account;

import com.kamalkavin96.backend.aiven.dto.api.account.request.AivenAccountRequest;
import com.kamalkavin96.backend.aiven.dto.api.account.response.AivenAccountDetailsResponse;
import com.kamalkavin96.backend.aiven.dto.api.account.response.AivenAccountAccessResponse;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.account.AivenAccountService;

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
@Tag(name = "Aiven Accounts")
@RequestMapping("/api/v1/aiven")
public class AivenAccountController {

        private final AivenAccountService accountService;

        @GetMapping("/accounts")
        @Operation(summary = "List locally synchronized Aiven accounts")
        public ResponseEntity<List<AivenAccountDetailsResponse>> getAllAccounts() {

                return ResponseEntity.ok(
                                accountService.getAllAccounts());
        }

        @GetMapping("/credentials/{credentialId}/accounts")
        @Operation(summary = "Fetch live Aiven accounts")
        public ResponseEntity<List<AivenAccountDetailsResponse>> getAccounts(
                        @PathVariable Long credentialId) {

                return ResponseEntity.ok(
                                accountService.getAccounts(credentialId));
        }

        @GetMapping("/credentials/{credentialId}/accounts/{accountId}")
        @Operation(summary = "Get live Aiven account details")
        public ResponseEntity<AivenAccountDetailsResponse> getAccount(
                        @PathVariable Long credentialId,
                        @PathVariable String accountId) {

                return ResponseEntity.ok(
                                accountService.getAccount(
                                                credentialId,
                                                accountId));
        }

        @PostMapping("/credentials/{credentialId}/accounts")
        @Operation(summary = "Create Aiven account")
        public ResponseEntity<AivenAccountDetailsResponse> createAccount(
                        @PathVariable Long credentialId,
                        @Valid @RequestBody AivenAccountRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(
                                                accountService.createAccount(
                                                                credentialId,
                                                                request));
        }

        @PutMapping("/credentials/{credentialId}/accounts/{accountId}")
        @Operation(summary = "Update Aiven account")
        public ResponseEntity<AivenAccountDetailsResponse> updateAccount(
                        @PathVariable Long credentialId,
                        @PathVariable String accountId,
                        @Valid @RequestBody AivenAccountRequest request) {

                return ResponseEntity.ok(
                                accountService.updateAccount(
                                                credentialId,
                                                accountId,
                                                request));
        }

        @DeleteMapping("/credentials/{credentialId}/accounts/{accountId}")
        @Operation(summary = "Delete Aiven account")
        public ResponseEntity<AivenMessageResponse> deleteAccount(
                        @PathVariable Long credentialId,
                        @PathVariable String accountId) {

                return ResponseEntity.ok(
                                accountService.deleteAccount(
                                                credentialId,
                                                accountId));
        }

        @PostMapping("/credentials/{credentialId}/accounts/sync")
        @Operation(summary = "Synchronize Aiven accounts")
        public ResponseEntity<List<AivenAccountDetailsResponse>> syncAccounts(
                        @PathVariable Long credentialId) {

                return ResponseEntity.ok(
                                accountService.syncAccounts(credentialId));
        }

        @GetMapping("/accounts/{accountId}/access")
        @Operation(summary = "List synchronized account credential access")
        public ResponseEntity<List<AivenAccountAccessResponse>> getAccountAccessDetails(

                        @PathVariable String accountId) {

                return ResponseEntity.ok(
                                accountService.getAccountAccessDetails(accountId));
        }
}