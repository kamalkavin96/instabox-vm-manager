package com.kamalkavin96.backend.tailscale.services;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.client.TailscaleDnsApiClient;
import com.kamalkavin96.backend.tailscale.dto.request.dns.*;
import com.kamalkavin96.backend.tailscale.dto.response.dns.*;
import com.kamalkavin96.backend.tailscale.entity.*;
import com.kamalkavin96.backend.tailscale.mapper.TailscaleDnsMapper;
import com.kamalkavin96.backend.tailscale.repository.*;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class TailscaleDnsService {

    private final TailscaleDnsApiClient apiClient;

    private final TailscaleDnsRepository repository;

    private final TailscaleAccountRepository accountRepository;

    private final TailscaleDnsPersistenceService persistenceService;

    private final TailscaleDnsMapper mapper;

    public List<TailscaleDnsResponse> getAllConfigurations() {

        return repository

            .findAllByOrderByTailnetAsc()

            .stream()

            .map(mapper::toResponse)

            .toList();
    }

    public TailscaleDnsResponse getById(Long id) {

        return repository.findById(id)

            .map(mapper::toResponse)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "DNS configuration not found"
                )
            );
    }

    public TailscaleDnsResponse getByAccount(
            Long accountId) {

        return repository.findByAccountId(accountId)

            .map(mapper::toResponse)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "DNS configuration not synchronized"
                )
            );
    }

    public List<TailscaleDnsResponse> getByMagicDns(
            Boolean enabled) {

        return repository

            .findByMagicDnsEnabledOrderByTailnetAsc(enabled)

            .stream()

            .map(mapper::toResponse)

            .toList();
    }

    public TailscaleDnsResponse getLiveConfiguration(
            Long accountId) {

        return mapper.toResponse(
            fetchConfiguration(accountId)
        );
    }

    public JsonNode getNameservers(Long accountId) {

        return apiClient.getNameservers(accountId);
    }

    public JsonNode getPreferences(Long accountId) {

        return apiClient.getPreferences(accountId);
    }

    public JsonNode getSearchPaths(Long accountId) {

        return apiClient.getSearchPaths(accountId);
    }

    public JsonNode getSplitDns(Long accountId) {

        return apiClient.getSplitDns(accountId);
    }

    public TailscaleDnsResponse syncConfiguration(
            Long accountId) {

        TailscaleDnsEntity entity =
            fetchConfiguration(accountId);

        return mapper.toResponse(
            persistenceService.upsert(entity)
        );
    }

    public TailscaleDnsResponse updateNameservers(
            Long accountId,
            TailscaleNameserversRequest request) {

        apiClient.updateNameservers(

            accountId,

            normalize(request.dns())
        );

        return refreshAfterWrite(accountId);
    }

    public TailscaleDnsResponse updatePreferences(
            Long accountId,
            TailscaleDnsPreferencesRequest request) {

        apiClient.updatePreferences(

            accountId,

            request.magicDNS()
        );

        return refreshAfterWrite(accountId);
    }

    public TailscaleDnsResponse updateSearchPaths(
            Long accountId,
            TailscaleSearchPathsRequest request) {

        apiClient.updateSearchPaths(

            accountId,

            normalize(request.searchPaths())
        );

        return refreshAfterWrite(accountId);
    }

    public TailscaleDnsResponse replaceSplitDns(
            Long accountId,
            TailscaleSplitDnsRequest request) {

        Map<String, List<String>> domains =
            new LinkedHashMap<>();

        request.domains().forEach((domain, servers) -> {

            domains.put(
                domain.trim(),
                normalize(servers)
            );
        });

        apiClient.replaceSplitDns(
            accountId,
            domains
        );

        return refreshAfterWrite(accountId);
    }

    public TailscaleDnsResponse upsertSplitDnsDomain(
            Long accountId,
            String domain,
            TailscaleNameserversRequest request) {

        validateDomain(domain);

        List<String> nameservers =
            normalize(request.dns());

        if (nameservers.isEmpty()) {

            throw new IllegalArgumentException(
                "At least one nameserver is required"
            );
        }

        apiClient.patchSplitDns(

            accountId,

            Map.of(domain, nameservers)
        );

        return refreshAfterWrite(accountId);
    }

    public TailscaleDnsResponse deleteSplitDnsDomain(
            Long accountId,
            String domain) {

        validateDomain(domain);

        Map<String, List<String>> patch =
            new LinkedHashMap<>();

        patch.put(domain, null);

        apiClient.patchSplitDns(
            accountId,
            patch
        );

        return refreshAfterWrite(accountId);
    }

    public TailscaleDnsSyncResponse syncAllConfigurations() {

        List<TailscaleAccountEntity> accounts =
            accountRepository.findAllByOrderByAccountNameAsc();

        List<TailscaleDnsSyncResponse.SyncFailure> failures =
            new ArrayList<>();

        int successfulAccounts = 0;

        for (TailscaleAccountEntity account : accounts) {

            try {

                syncConfiguration(account.getId());

                successfulAccounts++;

            } catch (Exception exception) {

                failures.add(
                    new TailscaleDnsSyncResponse.SyncFailure(

                        account.getId(),

                        account.getAccountName(),

                        safeError(exception)
                    )
                );
            }
        }

        String status = accounts.isEmpty()

            ? "EMPTY"

            : failures.isEmpty()

                ? "SUCCESS"

                : successfulAccounts == 0

                    ? "FAILED"

                    : "PARTIAL_SUCCESS";

        return new TailscaleDnsSyncResponse(

            status,

            accounts.size(),

            successfulAccounts,

            failures.size(),

            failures
        );
    }

    private TailscaleDnsEntity fetchConfiguration(
            Long accountId) {

        TailscaleAccountEntity account =
            accountRepository.findById(accountId)

                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Tailscale account not found"
                    )
                );

        JsonNode nameservers =
            apiClient.getNameservers(accountId);

        JsonNode preferences =
            apiClient.getPreferences(accountId);

        JsonNode searchPaths =
            apiClient.getSearchPaths(accountId);

        JsonNode splitDns =
            apiClient.getSplitDns(accountId);

        return mapper.toEntity(

            accountId,

            account.getTailnet(),

            nameservers,

            preferences,

            searchPaths,

            splitDns
        );
    }

    private TailscaleDnsResponse refreshAfterWrite(
            Long accountId) {

        try {

            return syncConfiguration(accountId);

        } catch (Exception exception) {

            throw new ResponseStatusException(

                HttpStatus.BAD_GATEWAY,

                "Remote DNS update completed, but local refresh failed. "
                    + "Synchronize before retrying."
            );
        }
    }

    private List<String> normalize(List<String> values) {

        return values.stream()

            .map(String::trim)

            .filter(value -> !value.isBlank())

            .distinct()

            .toList();
    }

    private void validateDomain(String domain) {

        if (domain == null ||
                domain.isBlank() ||
                domain.length() > 253 ||
                domain.contains("/") ||
                domain.chars().anyMatch(Character::isWhitespace)) {

            throw new IllegalArgumentException(
                "Invalid DNS domain"
            );
        }
    }

    private String safeError(Exception exception) {

        if (exception instanceof RestClientResponseException ex) {

            return "Tailscale API returned HTTP "
                + ex.getStatusCode().value();
        }

        return "DNS synchronization failed";
    }
}