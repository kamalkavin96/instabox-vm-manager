package com.kamalkavin96.backend.controller.cloudflare;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.dto.cloudflare.request.CreateAccountRequest;
import com.kamalkavin96.backend.dto.cloudflare.request.UpdateAccountName;
import com.kamalkavin96.backend.service.cloudflare.CloudflareAccountsListService;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PutMapping;

@RestController
@RequestMapping("/api/v1/cloudflare")
@RequiredArgsConstructor
@Tag(name = "Cloudflare - Account")
public class CloudflareAccountController {

    private final CloudflareAccountsListService cloudflareAccountsListService;

    @GetMapping("/accounts/list")
    public ResponseEntity<JsonNode> getAccountsList() {
        return ResponseEntity.ok(cloudflareAccountsListService.getAccountsList());
    }

    @GetMapping("/accounts/{accId}")
    public ResponseEntity<JsonNode> getMethodName(@PathVariable String accId) {
        return ResponseEntity.ok(cloudflareAccountsListService.getAccountsDetails(accId));
    }

    @PostMapping("/account")
    public ResponseEntity<JsonNode> createAccount(@RequestBody CreateAccountRequest createAccountRequest) {
        return ResponseEntity.ok(cloudflareAccountsListService.createAccount(createAccountRequest));
    }

    @PutMapping("account/{accountId}")
    public ResponseEntity<JsonNode> updateAccountName(@RequestBody UpdateAccountName updateAccountName,
            @PathVariable String accountId) {
        return ResponseEntity.ok(cloudflareAccountsListService.updateAccountName(updateAccountName));
    }

    @DeleteMapping("account/{accountId}")
    public ResponseEntity<JsonNode> deleteAccount(@PathVariable String accountId) {
        return ResponseEntity.ok(cloudflareAccountsListService.deleteAccount(accountId));
    }

}
