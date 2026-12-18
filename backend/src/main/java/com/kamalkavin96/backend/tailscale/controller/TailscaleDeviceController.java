package com.kamalkavin96.backend.tailscale.controller;

import com.kamalkavin96.backend.tailscale.dto.request.device.*;
import com.kamalkavin96.backend.tailscale.dto.response.device.*;
import com.kamalkavin96.backend.tailscale.services.TailscaleDeviceService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import tools.jackson.databind.JsonNode;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/tailscale/devices")
@Tag(name = "Tailscale Devices")
public class TailscaleDeviceController {
    private final TailscaleDeviceService service;

    @GetMapping
    @Operation(summary = "List all synchronized devices")
    public List<TailscaleDeviceResponse> getAllDevices() {
        return service.getAllDevices();
    }

    @GetMapping("/id/{id}")
    @Operation(summary = "Get device by database ID")
    public TailscaleDeviceResponse getById(
            @PathVariable
            Long id
    ) {
        return service.getDeviceById(id);
    }

    @GetMapping("/account/{accountId}")
    @Operation(summary = "List devices by account")
    public List<TailscaleDeviceResponse> getByAccount(
            @PathVariable
            Long accountId
    ) {
        return service.getDevicesByAccount(accountId);
    }

    @GetMapping("/account/{accountId}/{deviceId}")
    @Operation(summary = "Get synchronized device")
    public TailscaleDeviceResponse getDevice(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId
    ) {
        return service.getDevice(accountId, deviceId);
    }

    @GetMapping("/account/{accountId}/{deviceId}/details")
    @Operation(summary = "Get live device details")
    public JsonNode getDetails(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId
    ) {
        return service.getDeviceDetails(accountId, deviceId);
    }

    @PostMapping("/sync-all")
    @Operation(summary = "Synchronize devices across all accounts")
    public TailscaleDeviceSyncResponse syncAll(
            @RequestParam(defaultValue = "false")
            boolean removeMissing
    ) {
        return service.syncAllDevices(removeMissing);
    }

    @PostMapping("/account/{accountId}/sync")
    @Operation(summary = "Synchronize account devices")
    public int syncAccount(
            @PathVariable
            Long accountId,
            @RequestParam(defaultValue = "false")
            boolean removeMissing
    ) {
        return service.syncDevices(accountId, removeMissing);
    }

    @PostMapping("/account/{accountId}/{deviceId}/sync")
    @Operation(summary = "Synchronize individual device")
    public TailscaleDeviceResponse syncDevice(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId
    ) {
        return service.syncDevice(accountId, deviceId);
    }

    @PutMapping("/account/{accountId}/{deviceId}/name")
    @Operation(summary = "Rename device")
    public TailscaleDeviceResponse renameDevice(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId,
            @Valid
            @RequestBody
            TailscaleDeviceNameRequest request
    ) {
        return service.renameDevice(accountId, deviceId, request);
    }

    @PutMapping("/account/{accountId}/{deviceId}/authorization")
    @Operation(summary = "Authorize or deauthorize device")
    public TailscaleDeviceResponse updateAuthorization(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId,
            @Valid
            @RequestBody
            TailscaleDeviceAuthorizationRequest request
    ) {
        return service.updateAuthorization(accountId, deviceId, request);
    }

    @PutMapping("/account/{accountId}/{deviceId}/tags")
    @Operation(summary = "Update device tags")
    public TailscaleDeviceResponse updateTags(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId,
            @Valid
            @RequestBody
            TailscaleDeviceTagsRequest request
    ) {
        return service.updateTags(accountId, deviceId, request);
    }

    @PutMapping("/account/{accountId}/{deviceId}/key-expiry")
    @Operation(summary = "Update device key expiration settings")
    public TailscaleDeviceResponse updateKeyExpiry(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId,
            @Valid
            @RequestBody
            TailscaleDeviceKeyRequest request
    ) {
        return service.updateKeyExpiry(accountId, deviceId, request);
    }

    @PostMapping("/account/{accountId}/{deviceId}/expire")
    @Operation(summary = "Expire device key immediately")
    public TailscaleDeviceResponse expireDevice(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId
    ) {
        return service.expireDeviceKey(accountId, deviceId);
    }

    @GetMapping("/account/{accountId}/{deviceId}/routes")
    @Operation(summary = "Get advertised and approved routes")
    public TailscaleDeviceRoutesResponse getRoutes(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId
    ) {
        return service.getRoutes(accountId, deviceId);
    }

    @PutMapping("/account/{accountId}/{deviceId}/routes")
    @Operation(summary = "Update approved device routes")
    public TailscaleDeviceRoutesResponse updateRoutes(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId,
            @Valid
            @RequestBody
            TailscaleDeviceRoutesRequest request
    ) {
        return service.updateRoutes(accountId, deviceId, request);
    }

    @DeleteMapping("/account/{accountId}/{deviceId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove device from Tailnet")
    public void deleteDevice(
            @PathVariable
            Long accountId,
            @PathVariable
            String deviceId
    ) {
        service.deleteDevice(accountId, deviceId);
    }
}
