package com.kamalkavin96.backend.cloudflare.controller;

import com.kamalkavin96.backend.cloudflare.dto.request.domain.*;
import com.kamalkavin96.backend.cloudflare.dto.response.domain.CloudflareDomainResponse;
import com.kamalkavin96.backend.cloudflare.services.CloudflareDomainService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/domains")
public class CloudflareDomainController {

    private static final String ACCOUNT_PATH =
            "/account/{accountId}";

    private static final String DOMAIN_PATH =
            ACCOUNT_PATH + "/{domainName}";

    private final CloudflareDomainService domainService;

    @GetMapping
    public List<CloudflareDomainResponse> getAllDomains() {

        return domainService.getAllDomains();
    }

    @GetMapping("/id/{id}")
    public CloudflareDomainResponse getDomainById(
            @PathVariable Long id
    ) {

        return domainService.getDomainById(id);
    }

    @GetMapping(ACCOUNT_PATH)
    public List<CloudflareDomainResponse> getDomainsByAccount(
            @PathVariable String accountId
    ) {

        return domainService.getDomainsByAccount(accountId);
    }

    @GetMapping(DOMAIN_PATH)
    public CloudflareDomainResponse getDomain(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        return domainService.getDomain(
                accountId,
                domainName
        );
    }

    @GetMapping(DOMAIN_PATH + "/details")
    public Map<String, Object> getDomainDetails(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        return domainService.getDomainDetails(
                accountId,
                domainName
        );
    }

    @GetMapping(ACCOUNT_PATH + "/expiring")
    public List<CloudflareDomainResponse> getExpiringDomains(
            @PathVariable String accountId,
            @RequestParam(defaultValue = "30") int days
    ) {

        return domainService.getExpiringDomains(
                accountId,
                days
        );
    }

    @PostMapping(ACCOUNT_PATH + "/sync")
    public List<CloudflareDomainResponse> syncDomains(
            @PathVariable String accountId
    ) {

        return domainService.syncDomains(accountId);
    }

    @PostMapping(DOMAIN_PATH + "/sync")
    public CloudflareDomainResponse syncDomain(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        return domainService.syncDomain(
                accountId,
                domainName
        );
    }

    @GetMapping(ACCOUNT_PATH + "/search")
    public JsonNode searchDomains(
            @PathVariable String accountId,
            @RequestParam String q
    ) {

        return domainService.searchDomains(
                accountId,
                q
        );
    }

    @PostMapping(ACCOUNT_PATH + "/check")
    public JsonNode checkDomains(
            @PathVariable String accountId,
            @Valid @RequestBody
            CloudflareDomainCheckRequest request
    ) {

        return domainService.checkDomains(
                accountId,
                request
        );
    }

    @PostMapping(ACCOUNT_PATH + "/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode registerDomain(
            @PathVariable String accountId,
            @Valid @RequestBody
            CloudflareDomainRegisterRequest request
    ) {

        return domainService.registerDomain(
                accountId,
                request
        );
    }

    @PatchMapping(DOMAIN_PATH)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public JsonNode updateDomain(
            @PathVariable String accountId,
            @PathVariable String domainName,
            @Valid @RequestBody
            CloudflareDomainUpdateRequest request
    ) {

        return domainService.updateDomain(
                accountId,
                domainName,
                request
        );
    }

    @GetMapping(DOMAIN_PATH + "/registration-status")
    public JsonNode getRegistrationStatus(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        return domainService.getRegistrationStatus(
                accountId,
                domainName
        );
    }

    @GetMapping(DOMAIN_PATH + "/update-status")
    public JsonNode getUpdateStatus(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        return domainService.getUpdateStatus(
                accountId,
                domainName
        );
    }

    @GetMapping(DOMAIN_PATH + "/transfer-in-status")
    public JsonNode getTransferStatus(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        return domainService.getTransferStatus(
                accountId,
                domainName
        );
    }

    @GetMapping(ACCOUNT_PATH + "/extensions")
    public JsonNode getExtensions(
            @PathVariable String accountId,
            @RequestParam(required = false) String cursor
    ) {

        return domainService.getExtensions(
                accountId,
                cursor
        );
    }

    @GetMapping(ACCOUNT_PATH + "/extensions/{extension}")
    public JsonNode getExtension(
            @PathVariable String accountId,
            @PathVariable String extension
    ) {

        return domainService.getExtension(
                accountId,
                extension
        );
    }

    @DeleteMapping(DOMAIN_PATH + "/local")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLocalDomain(
            @PathVariable String accountId,
            @PathVariable String domainName
    ) {

        domainService.deleteLocalDomain(
                accountId,
                domainName
        );
    }
}