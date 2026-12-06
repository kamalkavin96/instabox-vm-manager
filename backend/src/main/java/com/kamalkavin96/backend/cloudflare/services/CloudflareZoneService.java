package com.kamalkavin96.backend.cloudflare.services;

import java.net.IDN;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.client.CloudflareZoneApiClient;

import com.kamalkavin96.backend.cloudflare.dto.request.zone.CloudflareZoneCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.zone.CloudflareZoneUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.zone.CloudflareZoneSettingRequest;

import com.kamalkavin96.backend.cloudflare.dto.response.zone.CloudflareZoneResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.zone.CloudflareZoneResponseDto;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareZoneEntity;

import com.kamalkavin96.backend.cloudflare.mapper.CloudflareZoneMapper;

import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareZoneRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareZoneService {

    private final CloudflareZoneApiClient
            cloudflareZoneApiClient;

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareZoneRepository
            cloudflareZoneRepository;

    private final CloudflareZonePersistenceService
            cloudflareZonePersistenceService;

    private final ObjectMapper objectMapper;

    // ==================================================
    // CREATE ZONE
    // ==================================================

    public CloudflareZoneResponse createZone(
            String accountId,
            CloudflareZoneCreateRequest request) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        String name = normalizeDomain(request.name());

        String type = request.type() == null

                ? "full"

                : request.type();

        JsonNode response =
                cloudflareZoneApiClient.createZone(
                        accountId,
                        account.getApiToken(),
                        name,
                        type
                );

        CloudflareZoneEntity entity =
                toEntity(accountId, response, null);

        return cloudflareZonePersistenceService.upsertZone(
                entity,
                account.getApiToken()
        );
    }

    // ==================================================
    // UPDATE ZONE
    // ==================================================

    public CloudflareZoneResponse updateZone(
            String accountId,
            String zoneId,
            CloudflareZoneUpdateRequest request) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        verifyRemoteZoneOwnership(account, zoneId);

        if (!request.isValidUpdate()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Exactly one zone property must be updated"
            );
        }

        Map<String, Object> payload =
                new LinkedHashMap<>();

        if (request.paused() != null) {

            payload.put(
                    "paused",
                    request.paused()
            );
        }

        if (request.type() != null) {

            payload.put(
                    "type",
                    request.type()
            );
        }

        if (request.vanityNameServers() != null) {

            payload.put(
                    "vanity_name_servers",
                    request.vanityNameServers()
            );
        }

        JsonNode response =
                cloudflareZoneApiClient.updateZone(
                        zoneId,
                        account.getApiToken(),
                        payload
                );

        CloudflareZoneEntity entity =
                toEntity(accountId, response, zoneId);

        return cloudflareZonePersistenceService.upsertZone(
                entity,
                account.getApiToken()
        );
    }

    // ==================================================
    // DELETE ZONE
    // ==================================================

    public void deleteZone(
            String accountId,
            String zoneId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        verifyRemoteZoneOwnership(account, zoneId);

        cloudflareZoneApiClient.deleteZone(
                zoneId,
                account.getApiToken()
        );

        cloudflareZonePersistenceService.deleteZone(
                accountId,
                zoneId,
                account.getApiToken()
        );
    }

    // ==================================================
    // GET ALL LOCAL ZONES
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareZoneResponse> getAllZones() {

        return CloudflareZoneMapper.toResponseList(

                cloudflareZoneRepository
                        .findAllByOrderByNameAsc()
        );
    }

    // ==================================================
    // GET ZONES BY ACCOUNT
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareZoneResponse> getZonesByAccountId(
            String accountId) {

        getAccount(accountId);

        return CloudflareZoneMapper.toResponseList(

                cloudflareZoneRepository
                        .findByAccountIdOrderByNameAsc(
                                accountId
                        )
        );
    }

    // ==================================================
    // GET ZONE BY DATABASE ID
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareZoneResponse getZoneById(Long id) {

        return cloudflareZoneRepository.findById(id)

                .map(CloudflareZoneMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare zone not found: " + id
                        ));
    }

    // ==================================================
    // GET ZONE BY CLOUDFLARE ID
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareZoneResponse getZone(
            String accountId,
            String zoneId) {

        return CloudflareZoneMapper.toResponse(

                getZoneEntity(accountId, zoneId)
        );
    }

    // ==================================================
    // GET ZONE BY DOMAIN NAME
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareZoneResponse getZoneByName(
            String accountId,
            String name) {

        return cloudflareZoneRepository

                .findByAccountIdAndName(
                        accountId,
                        normalizeDomain(name)
                )

                .map(CloudflareZoneMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare zone not found: " + name
                        ));
    }

    // ==================================================
    // GET ZONE DETAILS
    // ==================================================

    @Transactional(readOnly = true)
    public Map<String, Object> getZoneDetails(
            String accountId,
            String zoneId) {

        return getZoneEntity(accountId, zoneId)
                .getZoneDetails();
    }

    // ==================================================
    // GET ZONES BY STATUS
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareZoneResponse> getZonesByStatus(
            String accountId,
            String status) {

        getAccount(accountId);

        return CloudflareZoneMapper.toResponseList(

                cloudflareZoneRepository
                        .findByAccountIdAndStatus(
                                accountId,
                                status.toLowerCase(Locale.ROOT)
                        )
        );
    }

    // ==================================================
    // SYNC ALL ZONES
    // ==================================================

    public List<CloudflareZoneResponse> syncZones(
            String accountId,
            boolean removeMissing) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        List<JsonNode> zones =
                cloudflareZoneApiClient.getZones(
                        accountId,
                        account.getApiToken()
                );

        List<CloudflareZoneEntity> entities =
                zones.stream()

                        .map(zone ->
                                toEntity(
                                        accountId,
                                        zone,
                                        null
                                ))

                        .toList();

        return cloudflareZonePersistenceService.reconcileZones(
                accountId,
                entities,
                account.getApiToken(),
                removeMissing
        );
    }

    // ==================================================
    // SYNC INDIVIDUAL ZONE
    // ==================================================

    public CloudflareZoneResponse syncZone(
            String accountId,
            String zoneId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        JsonNode response =
                cloudflareZoneApiClient.getZone(
                        zoneId,
                        account.getApiToken()
                );

        CloudflareZoneEntity entity =
                toEntity(accountId, response, zoneId);

        return cloudflareZonePersistenceService.upsertZone(
                entity,
                account.getApiToken()
        );
    }

    // ==================================================
    // ACTIVATION CHECK
    // ==================================================

    public JsonNode triggerActivationCheck(
            String accountId,
            String zoneId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        verifyRemoteZoneOwnership(account, zoneId);

        return cloudflareZoneApiClient.triggerActivationCheck(
                zoneId,
                account.getApiToken()
        );
    }

    // ==================================================
    // GET ZONE SETTING
    // ==================================================

    public JsonNode getZoneSetting(
            String accountId,
            String zoneId,
            String settingId) {

        validateSettingId(settingId);

        CloudflareAccountEntity account =
                getAccount(accountId);

        verifyRemoteZoneOwnership(account, zoneId);

        return cloudflareZoneApiClient.getZoneSetting(
                zoneId,
                settingId,
                account.getApiToken()
        );
    }

    // ==================================================
    // UPDATE ZONE SETTING
    // ==================================================

    public JsonNode updateZoneSetting(
            String accountId,
            String zoneId,
            String settingId,
            CloudflareZoneSettingRequest request) {

        validateSettingId(settingId);

        if (request.value() == null
                || request.value().isNull()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Zone setting value is required"
            );
        }

        CloudflareAccountEntity account =
                getAccount(accountId);

        verifyRemoteZoneOwnership(account, zoneId);

        return cloudflareZoneApiClient.updateZoneSetting(
                zoneId,
                settingId,
                account.getApiToken(),
                request.value()
        );
    }

    // ==================================================
    // GET ACCOUNT
    // ==================================================

    private CloudflareAccountEntity getAccount(
            String accountId) {

        return cloudflareAccountRepository

                .findByAccountId(accountId)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare account not found: "
                                        + accountId
                        ));
    }

    // ==================================================
    // GET LOCAL ZONE ENTITY
    // ==================================================

    private CloudflareZoneEntity getZoneEntity(
            String accountId,
            String zoneId) {

        return cloudflareZoneRepository

                .findByAccountIdAndZoneId(
                        accountId,
                        zoneId
                )

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare zone not found: "
                                        + zoneId
                        ));
    }

    // ==================================================
    // VERIFY REMOTE OWNERSHIP
    // ==================================================

    private void verifyRemoteZoneOwnership(
            CloudflareAccountEntity account,
            String zoneId) {

        JsonNode zone =
                cloudflareZoneApiClient.getZone(
                        zoneId,
                        account.getApiToken()
                );

        String returnedAccountId =
                zone.path("account")
                        .path("id")
                        .asText("");

        String returnedZoneId =
                zone.path("id").asText("");

        if (!account.getAccountId().equals(returnedAccountId)
                || !zoneId.equals(returnedZoneId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Zone does not belong to the requested account"
            );
        }
    }

    // ==================================================
    // MAP REMOTE RESPONSE TO ENTITY
    // ==================================================

    private CloudflareZoneEntity toEntity(
            String accountId,
            JsonNode zoneDetails,
            String expectedZoneId) {

        if (zoneDetails == null
                || !zoneDetails.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare zone response"
            );
        }

        CloudflareZoneResponseDto zone =
                objectMapper.treeToValue(
                        zoneDetails,
                        CloudflareZoneResponseDto.class
                );

        if (zone == null
                || zone.id() == null
                || zone.id().isBlank()
                || zone.name() == null
                || zone.name().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare zone metadata"
            );
        }

        if (zone.account() == null
                || !accountId.equals(zone.account().id())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected Cloudflare account identifier"
            );
        }

        if (expectedZoneId != null
                && !expectedZoneId.equals(zone.id())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected Cloudflare zone identifier"
            );
        }

        Map<String, Object> details =
                objectMapper.convertValue(
                        zoneDetails,
                        new TypeReference<Map<String, Object>>() {
                        }
                );

        // Avoid persisting domain verification material.
        details.remove("verification_key");

        return CloudflareZoneMapper.toEntity(
                accountId,
                zone,
                details
        );
    }

    // ==================================================
    // NORMALIZE DOMAIN
    // ==================================================

    private String normalizeDomain(String name) {

        if (name == null || name.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Domain name is required"
            );
        }

        try {

            String domain = name.trim();

            if (domain.endsWith(".")) {

                domain = domain.substring(
                        0,
                        domain.length() - 1
                );
            }

            domain = IDN.toASCII(
                    domain,
                    IDN.USE_STD3_ASCII_RULES
            ).toLowerCase(Locale.ROOT);

            if (domain.isBlank()
                    || domain.length() > 253
                    || !domain.contains(".")) {

                throw new IllegalArgumentException();
            }

            return domain;

        } catch (IllegalArgumentException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid domain name"
            );
        }
    }

    // ==================================================
    // VALIDATE SETTING IDENTIFIER
    // ==================================================

    private void validateSettingId(String settingId) {

        if (settingId == null
                || !settingId.matches("[a-z0-9_]{1,100}")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Cloudflare zone setting identifier"
            );
        }
    }
}