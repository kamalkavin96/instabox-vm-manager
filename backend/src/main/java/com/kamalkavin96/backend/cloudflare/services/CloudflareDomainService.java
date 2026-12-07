package com.kamalkavin96.backend.cloudflare.services;

import com.kamalkavin96.backend.cloudflare.client.CloudflareDomainApiClient;
import com.kamalkavin96.backend.cloudflare.dto.request.domain.*;
import com.kamalkavin96.backend.cloudflare.dto.response.domain.*;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareDomainEntity;
import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareDomainMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDomainRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.net.IDN;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
public class CloudflareDomainService {

    private final CloudflareDomainApiClient domainApiClient;

    private final CloudflareDomainRepository domainRepository;

    private final CloudflareAccountRepository accountRepository;

    private final CloudflareDomainPersistenceService persistenceService;

    private final ObjectMapper objectMapper;

    // GET ALL DOMAINS

    @Transactional(readOnly = true)
    public List<CloudflareDomainResponse> getAllDomains() {

        return CloudflareDomainMapper.toResponseList(
                domainRepository.findAllByOrderByDomainNameAsc()
        );
    }

    // GET DOMAINS BY ACCOUNT

    @Transactional(readOnly = true)
    public List<CloudflareDomainResponse> getDomainsByAccount(
            String accountId
    ) {

        return CloudflareDomainMapper.toResponseList(

                domainRepository
                        .findByAccountIdOrderByDomainNameAsc(
                                accountId
                        )
        );
    }

    // GET DOMAIN BY DATABASE ID

    @Transactional(readOnly = true)
    public CloudflareDomainResponse getDomainById(Long id) {

        return domainRepository.findById(id)

                .map(CloudflareDomainMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Domain not found"
                        )
                );
    }

    // GET DOMAIN

    @Transactional(readOnly = true)
    public CloudflareDomainResponse getDomain(
            String accountId,
            String domainName
    ) {

        return CloudflareDomainMapper.toResponse(

                getDomainEntity(
                        accountId,
                        normalizeDomain(domainName)
                )
        );
    }

    // GET RAW DETAILS

    @Transactional(readOnly = true)
    public Map<String, Object> getDomainDetails(
            String accountId,
            String domainName
    ) {

        return getDomainEntity(
                accountId,
                normalizeDomain(domainName)
        ).getDomainDetails();
    }

    // GET EXPIRING DOMAINS

    @Transactional(readOnly = true)
    public List<CloudflareDomainResponse> getExpiringDomains(
            String accountId,
            int days
    ) {

        if (days < 1 || days > 3650) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Days must be between 1 and 3650"
            );
        }

        OffsetDateTime now =
                OffsetDateTime.now(ZoneOffset.UTC);

        return CloudflareDomainMapper.toResponseList(

                domainRepository
                        .findByAccountIdAndDomainExpiresAtBetweenOrderByDomainExpiresAtAsc(

                                accountId,

                                now,

                                now.plusDays(days)
                        )
        );
    }

    // SYNC ALL DOMAINS

    public List<CloudflareDomainResponse> syncDomains(
            String accountId
    ) {

        String token = getApiToken(accountId);

        List<CloudflareDomainEntity> domains =
                domainApiClient.getDomains(accountId, token)

                        .stream()

                        .map(node ->
                                toEntity(accountId, null, node)
                        )

                        .toList();

        return persistenceService.reconcileDomains(
                accountId,
                token,
                domains
        );
    }

    // SYNC SINGLE DOMAIN

    public CloudflareDomainResponse syncDomain(
            String accountId,
            String domainName
    ) {

        String name = normalizeDomain(domainName);

        String token = getApiToken(accountId);

        JsonNode result = domainApiClient.getDomain(
                accountId,
                name,
                token
        );

        return persistenceService.upsertDomain(
                toEntity(accountId, name, result),
                token
        );
    }

    // SEARCH AVAILABLE DOMAINS

    public JsonNode searchDomains(
            String accountId,
            String keyword
    ) {

        if (keyword == null
                || keyword.isBlank()
                || keyword.length() > 253) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid search keyword"
            );
        }

        return domainApiClient.searchDomains(
                accountId,
                keyword.trim(),
                getApiToken(accountId)
        );
    }

    // CHECK DOMAIN AVAILABILITY

    public JsonNode checkDomains(
            String accountId,
            CloudflareDomainCheckRequest request
    ) {

        List<String> domains = request.domains()

                .stream()

                .map(this::normalizeDomain)

                .distinct()

                .toList();

        return domainApiClient.checkDomains(
                accountId,
                domains,
                getApiToken(accountId)
        );
    }

    // REGISTER DOMAIN - BILLABLE OPERATION

    public JsonNode registerDomain(
            String accountId,
            CloudflareDomainRegisterRequest request
    ) {

        if (!request.confirmed()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Domain purchase confirmation required"
            );
        }

        String domainName =
                normalizeDomain(request.domainName());

        String token = getApiToken(accountId);

        // Recheck availability and price immediately before purchase.

        JsonNode checkResult = domainApiClient.checkDomains(

                accountId,

                List.of(domainName),

                token
        );

        JsonNode candidates = checkResult.path("domains");

        if (!candidates.isArray()) {

            throw new CloudflareApiException(
                    502,
                    "Invalid domain availability response"
            );
        }

        JsonNode candidate = null;

        for (JsonNode item : candidates) {

            if (domainName.equals(
                    item.path("name").asText()
            )) {

                candidate = item;

                break;
            }
        }

        if (candidate == null
                || !candidate.path("registrable").asBoolean(false)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Domain is no longer available"
            );
        }

        if (!"standard".equals(
                candidate.path("tier").asText()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only standard domain registrations are supported"
            );
        }

        JsonNode pricing = candidate.path("pricing");

        BigDecimal registrationCost =
                readPrice(pricing, "registration_cost");

        BigDecimal renewalCost =
                readPrice(pricing, "renewal_cost");

        String currency =
                pricing.path("currency").asText("");

        if (!currency.equalsIgnoreCase(request.currency())

                || registrationCost.compareTo(
                        request.expectedRegistrationCost()
                ) != 0

                || renewalCost.compareTo(
                        request.expectedRenewalCost()
                ) != 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Domain pricing changed. Review the latest price."
            );
        }

        // Returns workflow status, not a registration entity.

        return domainApiClient.registerDomain(

                accountId,

                domainName,

                Boolean.TRUE.equals(request.autoRenew()),

                token
        );
    }

    // UPDATE AUTO RENEWAL

    public JsonNode updateDomain(
            String accountId,
            String domainName,
            CloudflareDomainUpdateRequest request
    ) {

        return domainApiClient.updateDomain(

                accountId,

                normalizeDomain(domainName),

                request.autoRenew(),

                getApiToken(accountId)
        );
    }

    // REGISTRATION WORKFLOW STATUS

    public JsonNode getRegistrationStatus(
            String accountId,
            String domainName
    ) {

        return domainApiClient.getRegistrationStatus(

                accountId,

                normalizeDomain(domainName),

                getApiToken(accountId)
        );
    }

    // UPDATE WORKFLOW STATUS

    public JsonNode getUpdateStatus(
            String accountId,
            String domainName
    ) {

        return domainApiClient.getUpdateStatus(

                accountId,

                normalizeDomain(domainName),

                getApiToken(accountId)
        );
    }

    // TRANSFER STATUS

    public JsonNode getTransferStatus(
            String accountId,
            String domainName
    ) {

        return domainApiClient.getTransferStatus(

                accountId,

                normalizeDomain(domainName),

                getApiToken(accountId)
        );
    }

    // SUPPORTED EXTENSIONS

    public JsonNode getExtensions(
            String accountId,
            String cursor
    ) {

        return domainApiClient.getExtensions(

                accountId,

                getApiToken(accountId),

                cursor
        );
    }

    public JsonNode getExtension(
            String accountId,
            String extension
    ) {

        return domainApiClient.getExtension(

                accountId,

                extension,

                getApiToken(accountId)
        );
    }

    // DELETE LOCAL RECORD ONLY

    public void deleteLocalDomain(
            String accountId,
            String domainName
    ) {

        persistenceService.deleteLocalDomain(

                accountId,

                normalizeDomain(domainName)
        );
    }

    // PRIVATE METHODS

    private String getApiToken(String accountId) {

        return accountRepository.findByAccountId(accountId)

                .map(CloudflareAccountEntity::getApiToken)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare account not found"
                        )
                );
    }

    private CloudflareDomainEntity getDomainEntity(
            String accountId,
            String domainName
    ) {

        return domainRepository
                .findByAccountIdAndDomainName(
                        accountId,
                        domainName
                )

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Domain not found"
                        )
                );
    }

    private CloudflareDomainEntity toEntity(
            String accountId,
            String expectedDomainName,
            JsonNode node
    ) {

        if (node == null || !node.isObject()) {

            throw new CloudflareApiException(
                    502,
                    "Invalid domain registration response"
            );
        }

        CloudflareDomainResponseDto dto =
                objectMapper.convertValue(
                        node,
                        CloudflareDomainResponseDto.class
                );

        if (dto.domainName() == null
                || dto.domainName().isBlank()) {

            throw new CloudflareApiException(
                    502,
                    "Domain name missing"
            );
        }

        if (expectedDomainName != null
                && !expectedDomainName.equals(dto.domainName())) {

            throw new CloudflareApiException(
                    502,
                    "Domain name mismatch"
            );
        }

        Map<String, Object> details =
                objectMapper.convertValue(

                        node,

                        new TypeReference<Map<String, Object>>() {
                        }
                );

        return CloudflareDomainMapper.toEntity(
                accountId,
                dto,
                details
        );
    }

    private BigDecimal readPrice(
            JsonNode pricing,
            String field
    ) {

        try {

            BigDecimal value = new BigDecimal(
                    pricing.path(field).asText()
            );

            if (value.signum() < 0) {
                throw new NumberFormatException();
            }

            return value;

        } catch (NumberFormatException exception) {

            throw new CloudflareApiException(
                    502,
                    "Invalid Registrar pricing"
            );
        }
    }

    private String normalizeDomain(String domainName) {

        try {

            String domain = IDN.toASCII(

                    domainName.trim(),

                    IDN.USE_STD3_ASCII_RULES

            ).toLowerCase(Locale.ROOT);

            if (domain.length() > 253
                    || !domain.contains(".")
                    || domain.endsWith(".")) {

                throw new IllegalArgumentException();
            }

            return domain;

        } catch (IllegalArgumentException | NullPointerException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid domain name"
            );
        }
    }
}