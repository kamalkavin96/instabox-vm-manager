package com.kamalkavin96.backend.aws.controller.account;

import com.kamalkavin96.backend.aws.dto.request.account.AwsAccountRequest;
import com.kamalkavin96.backend.aws.dto.response.account.*;
import com.kamalkavin96.backend.aws.enums.AwsAuthenticationType;
import com.kamalkavin96.backend.aws.services.account.AwsAccountService;

import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/aws/accounts")
@RequiredArgsConstructor
@Tag(
    name = "AWS Account Management",
    description = "Register and manage AWS accounts"
)
public class AwsAccountController {
    private final AwsAccountService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AwsAccountResponse register(
            @Valid
            @RequestBody
            AwsAccountRequest request
    ) {
        return service.register(request);
    }

    @PostMapping("/verify")
    public AwsIdentityResponse verify(
            @Valid
            @RequestBody
            AwsAccountRequest request
    ) {
        return service.verify(request);
    }

    @GetMapping
    public List<AwsAccountResponse> getAccounts() {
        return service.getAccounts();
    }

    @GetMapping("/{id}")
    public AwsAccountResponse getAccount(
            @PathVariable
            Long id
    ) {
        return service.getAccount(id);
    }

    @GetMapping("/account-number/{accountNumber}")
    public AwsAccountResponse getByAccountNumber(
            @PathVariable
            String accountNumber
    ) {
        return service.getByAccountNumber(accountNumber);
    }

    @PutMapping("/{id}")
    public AwsAccountResponse update(
            @PathVariable
            Long id,
            @Valid
            @RequestBody
            AwsAccountRequest request
    ) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/verify")
    public AwsAccountResponse verifyStored(
            @PathVariable
            Long id
    ) {
        return service.verifyStored(id);
    }

    @PostMapping("/{id}/sync")
    public AwsAccountResponse synchronize(
            @PathVariable
            Long id
    ) {
        return service.synchronize(id);
    }

    @PostMapping("/sync-all")
    public Map<String, Object> synchronizeAll() {
        return service.synchronizeAll();
    }

    @GetMapping("/{id}/identity")
    public AwsIdentityResponse getIdentity(
            @PathVariable
            Long id
    ) {
        return service.getIdentity(id);
    }

    @GetMapping("/{id}/regions")
    public List<AwsRegionResponse> getRegions(
            @PathVariable
            Long id
    ) {
        return service.getRegions(id);
    }

    @GetMapping("/{id}/details")
    public Map<String, Object> getDetails(
            @PathVariable
            Long id
    ) {
        return service.getDetails(id);
    }

    @GetMapping("/status/{verified}")
    public List<AwsAccountResponse> getByStatus(
            @PathVariable
            boolean verified
    ) {
        return service.getByStatus(verified);
    }

    @GetMapping("/authentication/{type}")
    public List<AwsAccountResponse> getByAuthenticationType(
            @PathVariable
            AwsAuthenticationType type
    ) {
        return service.getByAuthenticationType(type);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable
            Long id
    ) {
        service.delete(id);
    }
}
