package com.kamalkavin96.backend.cloudflare.services;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.client.CloudflareTunnelApiClient;

import com.kamalkavin96.backend.cloudflare.dto.request.tunnel.CloudflareTunnelCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.tunnel.CloudflareTunnelUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.tunnel.CloudflareTunnelConfigRequest;

import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelResponseDto;
import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelTokenResponse;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareTunnelEntity;

import com.kamalkavin96.backend.cloudflare.mapper.CloudflareTunnelMapper;

import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareTunnelRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareTunnelService {

    private final CloudflareTunnelApiClient
            cloudflareTunnelApiClient;

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareTunnelRepository
            cloudflareTunnelRepository;

    private final CloudflareTunnelPersistenceService
            cloudflareTunnelPersistenceService;

    private final ObjectMapper objectMapper;

    // ==================================================
    // CREATE TUNNEL
    // ==================================================

    public CloudflareTunnelResponse createTunnel(
            String accountId,
            CloudflareTunnelCreateRequest request) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        JsonNode response =
                cloudflareTunnelApiClient.createTunnel(
                        accountId,
                        account.getApiToken(),
                        request.name().trim()
                );

        CloudflareTunnelEntity entity =
                toEntity(accountId, response, null);

        return cloudflareTunnelPersistenceService.upsertTunnel(
                entity,
                account.getApiToken()
        );
    }

    // ==================================================
    // UPDATE TUNNEL
    // ==================================================

    public CloudflareTunnelResponse updateTunnel(
            String accountId,
            String tunnelId,
            CloudflareTunnelUpdateRequest request) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        JsonNode response =
                cloudflareTunnelApiClient.updateTunnel(
                        accountId,
                        tunnelId,
                        account.getApiToken(),
                        request.name().trim()
                );

        CloudflareTunnelEntity entity =
                toEntity(accountId, response, tunnelId);

        return cloudflareTunnelPersistenceService.upsertTunnel(
                entity,
                account.getApiToken()
        );
    }

    // ==================================================
    // DELETE TUNNEL
    // ==================================================

    public void deleteTunnel(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        cloudflareTunnelApiClient.deleteTunnel(
                accountId,
                tunnelId,
                account.getApiToken()
        );

        cloudflareTunnelPersistenceService.deleteTunnel(
                accountId,
                tunnelId,
                account.getApiToken()
        );
    }

    // ==================================================
    // GET ALL LOCAL TUNNELS
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareTunnelResponse> getAllTunnels() {

        return CloudflareTunnelMapper.toResponseList(

                cloudflareTunnelRepository
                        .findAllByOrderByNameAsc()
        );
    }

    // ==================================================
    // GET TUNNELS BY ACCOUNT
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareTunnelResponse> getTunnelsByAccountId(
            String accountId) {

        getAccount(accountId);

        return CloudflareTunnelMapper.toResponseList(

                cloudflareTunnelRepository
                        .findByAccountIdOrderByNameAsc(accountId)
        );
    }

    // ==================================================
    // GET TUNNEL BY DATABASE ID
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareTunnelResponse getTunnelById(Long id) {

        return cloudflareTunnelRepository.findById(id)

                .map(CloudflareTunnelMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare tunnel not found: " + id
                        ));
    }

    // ==================================================
    // GET TUNNEL BY CLOUDFLARE ID
    // ==================================================

    @Transactional(readOnly = true)
    public CloudflareTunnelResponse getTunnel(
            String accountId,
            String tunnelId) {

        return CloudflareTunnelMapper.toResponse(

                getTunnelEntity(accountId, tunnelId)
        );
    }

    // ==================================================
    // GET RAW TUNNEL DETAILS
    // ==================================================

    @Transactional(readOnly = true)
    public Map<String, Object> getTunnelDetails(
            String accountId,
            String tunnelId) {

        return getTunnelEntity(accountId, tunnelId)
                .getTunnelDetails();
    }

    // ==================================================
    // GET TUNNELS BY STATUS
    // ==================================================

    @Transactional(readOnly = true)
    public List<CloudflareTunnelResponse> getTunnelsByStatus(
            String accountId,
            String status) {

        getAccount(accountId);

        return CloudflareTunnelMapper.toResponseList(

                cloudflareTunnelRepository
                        .findByAccountIdAndStatus(
                                accountId,
                                status
                        )
        );
    }

    // ==================================================
    // SYNC ALL TUNNELS
    // ==================================================

    public List<CloudflareTunnelResponse> syncTunnels(
            String accountId,
            boolean removeMissing) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        List<JsonNode> tunnels =
                cloudflareTunnelApiClient.getTunnels(
                        accountId,
                        account.getApiToken()
                );

        List<CloudflareTunnelEntity> entities =
                tunnels.stream()

                        .map(tunnel ->
                                toEntity(
                                        accountId,
                                        tunnel,
                                        null
                                ))

                        .toList();

        return cloudflareTunnelPersistenceService
                .reconcileTunnels(
                        accountId,
                        entities,
                        account.getApiToken(),
                        removeMissing
                );
    }

    // ==================================================
    // SYNC INDIVIDUAL TUNNEL
    // ==================================================

    public CloudflareTunnelResponse syncTunnel(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        JsonNode response =
                cloudflareTunnelApiClient.getTunnel(
                        accountId,
                        tunnelId,
                        account.getApiToken()
                );

        CloudflareTunnelEntity entity =
                toEntity(accountId, response, tunnelId);

        return cloudflareTunnelPersistenceService.upsertTunnel(
                entity,
                account.getApiToken()
        );
    }

    // ==================================================
    // GET TUNNEL TOKEN
    // ==================================================

    public CloudflareTunnelTokenResponse getTunnelToken(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        String token =
                cloudflareTunnelApiClient.getTunnelToken(
                        accountId,
                        tunnelId,
                        account.getApiToken()
                );

        return new CloudflareTunnelTokenResponse(
                tunnelId,
                token
        );
    }

    // ==================================================
    // GET CONFIGURATION
    // ==================================================

    public JsonNode getConfiguration(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        return cloudflareTunnelApiClient.getConfiguration(
                accountId,
                tunnelId,
                account.getApiToken()
        );
    }

    // ==================================================
    // UPDATE CONFIGURATION
    // ==================================================

    public JsonNode updateConfiguration(
            String accountId,
            String tunnelId,
            CloudflareTunnelConfigRequest request) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        validateIngress(request.config().ingress());

        Map<String, Object> payload =
                buildConfigurationPayload(request);

        return cloudflareTunnelApiClient.updateConfiguration(
                accountId,
                tunnelId,
                account.getApiToken(),
                payload
        );
    }

    // ==================================================
    // RESET CONFIGURATION
    // ==================================================

    public void resetConfiguration(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        cloudflareTunnelApiClient.resetConfiguration(
                accountId,
                tunnelId,
                account.getApiToken()
        );
    }

    // ==================================================
    // GET CONNECTIONS
    // ==================================================

    public JsonNode getConnections(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        return cloudflareTunnelApiClient.getConnections(
                accountId,
                tunnelId,
                account.getApiToken()
        );
    }

    // ==================================================
    // CLEAN UP CONNECTIONS
    // ==================================================

    public void cleanupConnections(
            String accountId,
            String tunnelId,
            String clientId,
            boolean all) {

        if (clientId == null || clientId.isBlank()) {

            if (!all) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Specify clientId or explicitly set all=true"
                );
            }

        } else {

            if (all) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Specify either clientId or all=true"
                );
            }

            try {

                UUID.fromString(clientId);

            } catch (IllegalArgumentException exception) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid client identifier"
                );
            }
        }

        CloudflareAccountEntity account =
                getAccount(accountId);

        cloudflareTunnelApiClient.cleanupConnections(
                accountId,
                tunnelId,
                account.getApiToken(),
                clientId
        );
    }

    // ==================================================
    // GET CONNECTOR DETAILS
    // ==================================================

    public JsonNode getConnector(
            String accountId,
            String tunnelId,
            String connectorId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        return cloudflareTunnelApiClient.getConnector(
                accountId,
                tunnelId,
                connectorId,
                account.getApiToken()
        );
    }

    // ==================================================
    // GET MANAGEMENT TOKEN
    // ==================================================

    public CloudflareTunnelTokenResponse getManagementToken(
            String accountId,
            String tunnelId) {

        CloudflareAccountEntity account =
                getAccount(accountId);

        String token =
                cloudflareTunnelApiClient.getManagementToken(
                        accountId,
                        tunnelId,
                        account.getApiToken()
                );

        return new CloudflareTunnelTokenResponse(
                tunnelId,
                token
        );
    }

    // ==================================================
    // PRIVATE METHODS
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

    private CloudflareTunnelEntity getTunnelEntity(
            String accountId,
            String tunnelId) {

        return cloudflareTunnelRepository

                .findByAccountIdAndTunnelId(
                        accountId,
                        tunnelId
                )

                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare tunnel not found: "
                                        + tunnelId
                        ));
    }

    private CloudflareTunnelEntity toEntity(
            String accountId,
            JsonNode tunnelDetails,
            String expectedTunnelId) {

        if (tunnelDetails == null
                || !tunnelDetails.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare Tunnel response"
            );
        }

        CloudflareTunnelResponseDto tunnel =
                objectMapper.treeToValue(
                        tunnelDetails,
                        CloudflareTunnelResponseDto.class
                );

        if (tunnel == null
                || tunnel.id() == null
                || tunnel.id().isBlank()
                || tunnel.name() == null
                || tunnel.name().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare Tunnel metadata"
            );
        }

        if (tunnel.accountTag() != null
                && !accountId.equals(tunnel.accountTag())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected Cloudflare account identifier"
            );
        }

        if (expectedTunnelId != null
                && !expectedTunnelId.equals(tunnel.id())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected Cloudflare tunnel identifier"
            );
        }

        if (tunnel.deletedAt() != null) {

            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "Cloudflare tunnel has been deleted"
            );
        }

        Map<String, Object> details =
                objectMapper.convertValue(
                        tunnelDetails,
                        new TypeReference<Map<String, Object>>() {
                        }
                );

        // Do not persist credential fields if returned.
        details.remove("token");
        details.remove("tunnel_secret");
        details.remove("credentials");

        return CloudflareTunnelMapper.toEntity(
                accountId,
                tunnel,
                details
        );
    }

    private void validateIngress(
            List<CloudflareTunnelConfigRequest.Ingress> ingress) {

        if (ingress == null || ingress.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one ingress rule is required"
            );
        }

        for (int i = 0; i < ingress.size(); i++) {

            CloudflareTunnelConfigRequest.Ingress rule =
                    ingress.get(i);

            boolean catchAll =
                    isBlank(rule.hostname())
                            && isBlank(rule.path());

            boolean last = i == ingress.size() - 1;

            if (catchAll && !last) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Catch-all ingress rule must be last"
                );
            }

            if (last && !catchAll) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Final ingress rule must be a catch-all rule"
                );
            }
        }
    }

    private Map<String, Object> buildConfigurationPayload(
            CloudflareTunnelConfigRequest request) {

        List<Map<String, Object>> ingressRules =
                new ArrayList<>();

        for (CloudflareTunnelConfigRequest.Ingress ingress :
                request.config().ingress()) {

            Map<String, Object> rule =
                    new LinkedHashMap<>();

            if (!isBlank(ingress.hostname())) {

                rule.put(
                        "hostname",
                        ingress.hostname()
                );
            }

            if (!isBlank(ingress.path())) {

                rule.put(
                        "path",
                        ingress.path()
                );
            }

            rule.put(
                    "service",
                    ingress.service()
            );

            if (ingress.originRequest() != null) {

                rule.put(
                        "originRequest",
                        ingress.originRequest()
                );
            }

            ingressRules.add(rule);
        }

        Map<String, Object> config =
                new LinkedHashMap<>();

        config.put("ingress", ingressRules);

        if (request.config().originRequest() != null) {

            config.put(
                    "originRequest",
                    request.config().originRequest()
            );
        }

        return Map.of("config", config);
    }

    private boolean isBlank(String value) {

        return value == null || value.isBlank();
    }
}