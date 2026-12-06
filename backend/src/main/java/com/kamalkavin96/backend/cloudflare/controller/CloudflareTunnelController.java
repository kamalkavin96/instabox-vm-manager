package com.kamalkavin96.backend.cloudflare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.cloudflare.dto.request.tunnel.CloudflareTunnelCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.tunnel.CloudflareTunnelUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.tunnel.CloudflareTunnelConfigRequest;

import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelTokenResponse;

import com.kamalkavin96.backend.cloudflare.services.CloudflareTunnelService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/tunnels")
public class CloudflareTunnelController {

    private final CloudflareTunnelService
            cloudflareTunnelService;

    // ==================================================
    // CREATE TUNNEL
    // ==================================================

    @PostMapping("/account/{accountId}")
    public ResponseEntity<CloudflareTunnelResponse> createTunnel(
            @PathVariable String accountId,
            @Valid @RequestBody
            CloudflareTunnelCreateRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .body(
                        cloudflareTunnelService.createTunnel(
                                accountId,
                                request
                        )
                );
    }

    // ==================================================
    // UPDATE TUNNEL
    // ==================================================

    @PatchMapping("/account/{accountId}/{tunnelId}")
    public ResponseEntity<CloudflareTunnelResponse> updateTunnel(
            @PathVariable String accountId,
            @PathVariable String tunnelId,
            @Valid @RequestBody
            CloudflareTunnelUpdateRequest request) {

        return ResponseEntity.ok(

                cloudflareTunnelService.updateTunnel(
                        accountId,
                        tunnelId,
                        request
                )
        );
    }

    // ==================================================
    // DELETE TUNNEL
    // ==================================================

    @DeleteMapping("/account/{accountId}/{tunnelId}")
    public ResponseEntity<Void> deleteTunnel(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        cloudflareTunnelService.deleteTunnel(
                accountId,
                tunnelId
        );

        return ResponseEntity.noContent().build();
    }

    // ==================================================
    // GET ALL TUNNELS
    // ==================================================

    @GetMapping
    public ResponseEntity<List<CloudflareTunnelResponse>>
            getAllTunnels() {

        return ResponseEntity.ok(
                cloudflareTunnelService.getAllTunnels()
        );
    }

    // ==================================================
    // GET TUNNEL BY DATABASE ID
    // ==================================================

    @GetMapping("/id/{id}")
    public ResponseEntity<CloudflareTunnelResponse> getTunnelById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                cloudflareTunnelService.getTunnelById(id)
        );
    }

    // ==================================================
    // GET ACCOUNT TUNNELS
    // ==================================================

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<CloudflareTunnelResponse>>
            getTunnelsByAccountId(
                    @PathVariable String accountId) {

        return ResponseEntity.ok(

                cloudflareTunnelService
                        .getTunnelsByAccountId(accountId)
        );
    }

    // ==================================================
    // GET TUNNEL
    // ==================================================

    @GetMapping("/account/{accountId}/{tunnelId}")
    public ResponseEntity<CloudflareTunnelResponse> getTunnel(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        return ResponseEntity.ok(

                cloudflareTunnelService.getTunnel(
                        accountId,
                        tunnelId
                )
        );
    }

    // ==================================================
    // GET RAW DETAILS
    // ==================================================

    @GetMapping("/account/{accountId}/{tunnelId}/details")
    public ResponseEntity<Map<String, Object>> getTunnelDetails(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        return ResponseEntity.ok(

                cloudflareTunnelService.getTunnelDetails(
                        accountId,
                        tunnelId
                )
        );
    }

    // ==================================================
    // GET BY STATUS
    // ==================================================

    @GetMapping("/account/{accountId}/status/{status}")
    public ResponseEntity<List<CloudflareTunnelResponse>>
            getTunnelsByStatus(
                    @PathVariable String accountId,
                    @PathVariable String status) {

        return ResponseEntity.ok(

                cloudflareTunnelService.getTunnelsByStatus(
                        accountId,
                        status
                )
        );
    }

    // ==================================================
    // SYNC ALL TUNNELS
    // ==================================================

    @PostMapping("/account/{accountId}/sync")
    public ResponseEntity<List<CloudflareTunnelResponse>>
            syncTunnels(
                    @PathVariable String accountId,
                    @RequestParam(defaultValue = "false")
                    boolean removeMissing) {

        return ResponseEntity.ok(

                cloudflareTunnelService.syncTunnels(
                        accountId,
                        removeMissing
                )
        );
    }

    // ==================================================
    // SYNC INDIVIDUAL TUNNEL
    // ==================================================

    @PostMapping("/account/{accountId}/{tunnelId}/sync")
    public ResponseEntity<CloudflareTunnelResponse> syncTunnel(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        return ResponseEntity.ok(

                cloudflareTunnelService.syncTunnel(
                        accountId,
                        tunnelId
                )
        );
    }

    // ==================================================
    // GET TUNNEL TOKEN
    // ==================================================

    @GetMapping("/account/{accountId}/{tunnelId}/token")
    public ResponseEntity<CloudflareTunnelTokenResponse>
            getTunnelToken(
                    @PathVariable String accountId,
                    @PathVariable String tunnelId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        cloudflareTunnelService.getTunnelToken(
                                accountId,
                                tunnelId
                        )
                );
    }

    // ==================================================
    // GET CONFIGURATION
    // ==================================================

    @GetMapping("/account/{accountId}/{tunnelId}/configurations")
    public ResponseEntity<JsonNode> getConfiguration(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        cloudflareTunnelService.getConfiguration(
                                accountId,
                                tunnelId
                        )
                );
    }

    // ==================================================
    // UPDATE CONFIGURATION
    // ==================================================

    @PutMapping("/account/{accountId}/{tunnelId}/configurations")
    public ResponseEntity<JsonNode> updateConfiguration(
            @PathVariable String accountId,
            @PathVariable String tunnelId,
            @Valid @RequestBody
            CloudflareTunnelConfigRequest request) {

        return ResponseEntity.ok(

                cloudflareTunnelService.updateConfiguration(
                        accountId,
                        tunnelId,
                        request
                )
        );
    }

    // ==================================================
    // RESET CONFIGURATION
    // ==================================================

    @DeleteMapping("/account/{accountId}/{tunnelId}/configurations")
    public ResponseEntity<Void> resetConfiguration(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        cloudflareTunnelService.resetConfiguration(
                accountId,
                tunnelId
        );

        return ResponseEntity.noContent().build();
    }

    // ==================================================
    // GET CONNECTIONS
    // ==================================================

    @GetMapping("/account/{accountId}/{tunnelId}/connections")
    public ResponseEntity<JsonNode> getConnections(
            @PathVariable String accountId,
            @PathVariable String tunnelId) {

        return ResponseEntity.ok(

                cloudflareTunnelService.getConnections(
                        accountId,
                        tunnelId
                )
        );
    }

    // ==================================================
    // CLEAN UP CONNECTIONS
    // ==================================================

    @DeleteMapping("/account/{accountId}/{tunnelId}/connections")
    public ResponseEntity<Void> cleanupConnections(
            @PathVariable String accountId,
            @PathVariable String tunnelId,
            @RequestParam(required = false)
            String clientId,
            @RequestParam(defaultValue = "false")
            boolean all) {

        cloudflareTunnelService.cleanupConnections(
                accountId,
                tunnelId,
                clientId,
                all
        );

        return ResponseEntity.noContent().build();
    }

    // ==================================================
    // GET CONNECTOR DETAILS
    // ==================================================

    @GetMapping(
            "/account/{accountId}/{tunnelId}/connectors/{connectorId}"
    )
    public ResponseEntity<JsonNode> getConnector(
            @PathVariable String accountId,
            @PathVariable String tunnelId,
            @PathVariable String connectorId) {

        return ResponseEntity.ok(

                cloudflareTunnelService.getConnector(
                        accountId,
                        tunnelId,
                        connectorId
                )
        );
    }

    // ==================================================
    // GET MANAGEMENT TOKEN
    // ==================================================

    @PostMapping("/account/{accountId}/{tunnelId}/management")
    public ResponseEntity<CloudflareTunnelTokenResponse>
            getManagementToken(
                    @PathVariable String accountId,
                    @PathVariable String tunnelId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        cloudflareTunnelService.getManagementToken(
                                accountId,
                                tunnelId
                        )
                );
    }
}