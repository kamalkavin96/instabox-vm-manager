package com.kamalkavin96.backend.tailscale.controller;

import com.kamalkavin96.backend.tailscale.dto.request.dns.*;
import com.kamalkavin96.backend.tailscale.dto.response.dns.*;
import com.kamalkavin96.backend.tailscale.services.TailscaleDnsService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.*;

import tools.jackson.databind.JsonNode;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/tailscale/dns")
@Tag(name = "Tailscale DNS")
public class TailscaleDnsController {
    private final TailscaleDnsService service;

    @GetMapping
    @Operation(summary = "List synchronized DNS configurations")
    public List<TailscaleDnsResponse> getAll() {
        return service.getAllConfigurations();
    }

    @GetMapping("/id/{id}")
    public TailscaleDnsResponse getById(
            @PathVariable
            Long id
    ) {
        return service.getById(id);
    }

    @GetMapping("/account/{accountId}")
    public TailscaleDnsResponse getByAccount(
            @PathVariable
            Long accountId
    ) {
        return service.getByAccount(accountId);
    }

    @GetMapping("/magic-dns/{enabled}")
    public List<TailscaleDnsResponse> getByMagicDns(
            @PathVariable
            Boolean enabled
    ) {
        return service.getByMagicDns(enabled);
    }

    @GetMapping("/account/{accountId}/details")
    public TailscaleDnsResponse getLiveDetails(
            @PathVariable
            Long accountId
    ) {
        return service.getLiveConfiguration(accountId);
    }

    @GetMapping("/account/{accountId}/nameservers")
    public JsonNode getNameservers(
            @PathVariable
            Long accountId
    ) {
        return service.getNameservers(accountId);
    }

    @PutMapping("/account/{accountId}/nameservers")
    public TailscaleDnsResponse updateNameservers(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            TailscaleNameserversRequest request
    ) {
        return service.updateNameservers(accountId, request);
    }

    @GetMapping("/account/{accountId}/preferences")
    public JsonNode getPreferences(
            @PathVariable
            Long accountId
    ) {
        return service.getPreferences(accountId);
    }

    @PutMapping("/account/{accountId}/preferences")
    public TailscaleDnsResponse updatePreferences(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            TailscaleDnsPreferencesRequest request
    ) {
        return service.updatePreferences(accountId, request);
    }

    @GetMapping("/account/{accountId}/searchpaths")
    public JsonNode getSearchPaths(
            @PathVariable
            Long accountId
    ) {
        return service.getSearchPaths(accountId);
    }

    @PutMapping("/account/{accountId}/searchpaths")
    public TailscaleDnsResponse updateSearchPaths(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            TailscaleSearchPathsRequest request
    ) {
        return service.updateSearchPaths(accountId, request);
    }

    @GetMapping("/account/{accountId}/split-dns")
    public JsonNode getSplitDns(
            @PathVariable
            Long accountId
    ) {
        return service.getSplitDns(accountId);
    }

    @PutMapping("/account/{accountId}/split-dns")
    public TailscaleDnsResponse replaceSplitDns(
            @PathVariable
            Long accountId,
            @Valid
            @RequestBody
            TailscaleSplitDnsRequest request
    ) {
        return service.replaceSplitDns(accountId, request);
    }

    @PutMapping("/account/{accountId}/split-dns/domain")
    public TailscaleDnsResponse upsertDomain(
            @PathVariable
            Long accountId,
            @RequestParam
            String domain,
            @Valid
            @RequestBody
            TailscaleNameserversRequest request
    ) {
        return service.upsertSplitDnsDomain(accountId, domain, request);
    }

    @DeleteMapping("/account/{accountId}/split-dns/domain")
    public TailscaleDnsResponse deleteDomain(
            @PathVariable
            Long accountId,
            @RequestParam
            String domain
    ) {
        return service.deleteSplitDnsDomain(accountId, domain);
    }

    @PostMapping("/account/{accountId}/sync")
    public TailscaleDnsResponse syncAccount(
            @PathVariable
            Long accountId
    ) {
        return service.syncConfiguration(accountId);
    }

    @PostMapping("/sync-all")
    public TailscaleDnsSyncResponse syncAll() {
        return service.syncAllConfigurations();
    }
}
