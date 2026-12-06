package com.kamalkavin96.backend.cloudflare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.cloudflare.dto.request.zone.CloudflareZoneCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.zone.CloudflareZoneUpdateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.zone.CloudflareZoneSettingRequest;

import com.kamalkavin96.backend.cloudflare.dto.response.zone.CloudflareZoneResponse;

import com.kamalkavin96.backend.cloudflare.services.CloudflareZoneService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import tools.jackson.databind.JsonNode;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/zones")
public class CloudflareZoneController {

    private final CloudflareZoneService
            cloudflareZoneService;

    // ==================================================
    // CREATE ZONE
    // ==================================================

    @PostMapping("/account/{accountId}")
    public ResponseEntity<CloudflareZoneResponse> createZone(
            @PathVariable String accountId,
            @Valid @RequestBody
            CloudflareZoneCreateRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)

                .body(
                        cloudflareZoneService.createZone(
                                accountId,
                                request
                        )
                );
    }

    // ==================================================
    // UPDATE ZONE
    // ==================================================

    @PatchMapping("/account/{accountId}/{zoneId}")
    public ResponseEntity<CloudflareZoneResponse> updateZone(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @Valid @RequestBody
            CloudflareZoneUpdateRequest request) {

        return ResponseEntity.ok(

                cloudflareZoneService.updateZone(
                        accountId,
                        zoneId,
                        request
                )
        );
    }

    // ==================================================
    // DELETE ZONE
    // ==================================================

    @DeleteMapping("/account/{accountId}/{zoneId}")
    public ResponseEntity<Void> deleteZone(
            @PathVariable String accountId,
            @PathVariable String zoneId) {

        cloudflareZoneService.deleteZone(
                accountId,
                zoneId
        );

        return ResponseEntity.noContent().build();
    }

    // ==================================================
    // GET ALL ZONES
    // ==================================================

    @GetMapping
    public ResponseEntity<List<CloudflareZoneResponse>>
            getAllZones() {

        return ResponseEntity.ok(

                cloudflareZoneService.getAllZones()
        );
    }

    // ==================================================
    // GET ZONE BY DATABASE ID
    // ==================================================

    @GetMapping("/id/{id}")
    public ResponseEntity<CloudflareZoneResponse> getZoneById(
            @PathVariable Long id) {

        return ResponseEntity.ok(

                cloudflareZoneService.getZoneById(id)
        );
    }

    // ==================================================
    // GET ZONES BY ACCOUNT
    // ==================================================

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<CloudflareZoneResponse>>
            getZonesByAccountId(
                    @PathVariable String accountId) {

        return ResponseEntity.ok(

                cloudflareZoneService
                        .getZonesByAccountId(accountId)
        );
    }

    // ==================================================
    // GET INDIVIDUAL ZONE
    // ==================================================

    @GetMapping("/account/{accountId}/{zoneId}")
    public ResponseEntity<CloudflareZoneResponse> getZone(
            @PathVariable String accountId,
            @PathVariable String zoneId) {

        return ResponseEntity.ok(

                cloudflareZoneService.getZone(
                        accountId,
                        zoneId
                )
        );
    }

    // ==================================================
    // GET ZONE BY NAME
    // ==================================================

    @GetMapping("/account/{accountId}/name/{name}")
    public ResponseEntity<CloudflareZoneResponse> getZoneByName(
            @PathVariable String accountId,
            @PathVariable String name) {

        return ResponseEntity.ok(

                cloudflareZoneService.getZoneByName(
                        accountId,
                        name
                )
        );
    }

    // ==================================================
    // GET RAW ZONE DETAILS
    // ==================================================

    @GetMapping("/account/{accountId}/{zoneId}/details")
    public ResponseEntity<Map<String, Object>> getZoneDetails(
            @PathVariable String accountId,
            @PathVariable String zoneId) {

        return ResponseEntity.ok(

                cloudflareZoneService.getZoneDetails(
                        accountId,
                        zoneId
                )
        );
    }

    // ==================================================
    // GET ZONES BY STATUS
    // ==================================================

    @GetMapping("/account/{accountId}/status/{status}")
    public ResponseEntity<List<CloudflareZoneResponse>>
            getZonesByStatus(
                    @PathVariable String accountId,
                    @PathVariable String status) {

        return ResponseEntity.ok(

                cloudflareZoneService.getZonesByStatus(
                        accountId,
                        status
                )
        );
    }

    // ==================================================
    // SYNC ALL ZONES
    // ==================================================

    @PostMapping("/account/{accountId}/sync")
    public ResponseEntity<List<CloudflareZoneResponse>>
            syncZones(
                    @PathVariable String accountId,
                    @RequestParam(defaultValue = "false")
                    boolean removeMissing) {

        return ResponseEntity.ok(

                cloudflareZoneService.syncZones(
                        accountId,
                        removeMissing
                )
        );
    }

    // ==================================================
    // SYNC INDIVIDUAL ZONE
    // ==================================================

    @PostMapping("/account/{accountId}/{zoneId}/sync")
    public ResponseEntity<CloudflareZoneResponse> syncZone(
            @PathVariable String accountId,
            @PathVariable String zoneId) {

        return ResponseEntity.ok(

                cloudflareZoneService.syncZone(
                        accountId,
                        zoneId
                )
        );
    }

    // ==================================================
    // ACTIVATION CHECK
    // ==================================================

    @PutMapping("/account/{accountId}/{zoneId}/activation-check")
    public ResponseEntity<JsonNode> triggerActivationCheck(
            @PathVariable String accountId,
            @PathVariable String zoneId) {

        return ResponseEntity.ok(

                cloudflareZoneService.triggerActivationCheck(
                        accountId,
                        zoneId
                )
        );
    }

    // ==================================================
    // GET ZONE SETTING
    // ==================================================

    @GetMapping("/account/{accountId}/{zoneId}/settings/{settingId}")
    public ResponseEntity<JsonNode> getZoneSetting(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String settingId) {

        return ResponseEntity.ok(

                cloudflareZoneService.getZoneSetting(
                        accountId,
                        zoneId,
                        settingId
                )
        );
    }

    // ==================================================
    // UPDATE ZONE SETTING
    // ==================================================

    @PatchMapping("/account/{accountId}/{zoneId}/settings/{settingId}")
    public ResponseEntity<JsonNode> updateZoneSetting(
            @PathVariable String accountId,
            @PathVariable String zoneId,
            @PathVariable String settingId,
            @Valid @RequestBody
            CloudflareZoneSettingRequest request) {

        return ResponseEntity.ok(

                cloudflareZoneService.updateZoneSetting(
                        accountId,
                        zoneId,
                        settingId,
                        request
                )
        );
    }
}