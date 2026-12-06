package com.kamalkavin96.backend.huggingface.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.huggingface.dto.request.account.HuggingFaceAccountRequest;
import com.kamalkavin96.backend.huggingface.dto.response.account.HuggingFaceAccountResponse;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceAccountService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/huggingface/accounts")
public class HuggingFaceAccountController {

        private final HuggingFaceAccountService huggingFaceAccountService;

        @PostMapping
        public ResponseEntity<HuggingFaceAccountResponse> addAccount(
                        @Valid @RequestBody HuggingFaceAccountRequest request) {

                return ResponseEntity.ok(
                                huggingFaceAccountService.addAccount(
                                                request.apiKey()));
        }

        @GetMapping
        public ResponseEntity<List<HuggingFaceAccountResponse>> getAllAccounts() {

                return ResponseEntity.ok(
                                huggingFaceAccountService.getAllAccounts());
        }

        @GetMapping("/{accountId}")
        public ResponseEntity<HuggingFaceAccountResponse> getAccountByAccountId(
                        @PathVariable String accountId) {

                return ResponseEntity.ok(
                                huggingFaceAccountService.getAccountByAccountId(accountId));
        }

        @DeleteMapping("/{accountId}")
        public ResponseEntity<Void> deleteAccountByAccountId(@PathVariable String accountId) {

                huggingFaceAccountService.deleteAccountByAccountId(accountId);
                return ResponseEntity.noContent().build();
        }
}