package com.kamalkavin96.backend.tailscale.services;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.HashSet;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.client.TailscaleDeviceApiClient;
import com.kamalkavin96.backend.tailscale.dto.request.device.*;
import com.kamalkavin96.backend.tailscale.dto.response.device.*;
import com.kamalkavin96.backend.tailscale.entity.TailscaleDeviceEntity;
import com.kamalkavin96.backend.tailscale.entity.TailscaleAccountEntity;
import com.kamalkavin96.backend.tailscale.mapper.TailscaleDeviceMapper;
import com.kamalkavin96.backend.tailscale.repository.TailscaleDeviceRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAccountRepository;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class TailscaleDeviceService {

    private final TailscaleDeviceApiClient apiClient;

    private final TailscaleDeviceRepository repository;

    private final TailscaleAccountRepository accountRepository;

    private final TailscaleDevicePersistenceService persistenceService;

    private final TailscaleDeviceMapper mapper;

    public List<TailscaleDeviceResponse> getAllDevices() {

        return repository.findAllByOrderByHostnameAsc()

            .stream()

            .map(mapper::toResponse)

            .toList();
    }

    public List<TailscaleDeviceResponse> getDevicesByAccount(
            Long accountId) {

        return repository
            .findByAccountIdOrderByHostnameAsc(accountId)

            .stream()

            .map(mapper::toResponse)

            .toList();
    }

    public TailscaleDeviceResponse getDeviceById(Long id) {

        return repository.findById(id)

            .map(mapper::toResponse)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Tailscale device not found"
                )
            );
    }

    public TailscaleDeviceResponse getDevice(
            Long accountId,
            String deviceId) {

        return mapper.toResponse(
            findDevice(accountId, deviceId)
        );
    }

    public JsonNode getDeviceDetails(
            Long accountId,
            String deviceId) {

        findDevice(accountId, deviceId);

        return apiClient.getDevice(accountId, deviceId);
    }

    public int syncDevices(
            Long accountId,
            boolean removeMissing) {

        JsonNode response =
            apiClient.getDevices(accountId);

        Map<String, TailscaleDeviceEntity> devices =
            new LinkedHashMap<>();

        response.forEach(node -> {

            TailscaleDeviceEntity entity =
                mapper.toEntity(accountId, node);

            devices.put(
                entity.getDeviceId(),
                entity
            );
        });

        return persistenceService.saveAll(

            accountId,

            new ArrayList<>(devices.values()),

            removeMissing
        );
    }

    public TailscaleDeviceResponse syncDevice(
            Long accountId,
            String deviceId) {

        findDevice(accountId, deviceId);

        JsonNode response = apiClient.getDevice(
            accountId,
            deviceId
        );

        TailscaleDeviceEntity entity =
            mapper.toEntity(accountId, response);

        if (!deviceId.equals(entity.getDeviceId())) {

            throw new IllegalStateException(
                "Unexpected device identifier"
            );
        }

        return mapper.toResponse(
            persistenceService.upsert(entity)
        );
    }

    public TailscaleDeviceSyncResponse syncAllDevices(
            boolean removeMissing) {

        List<TailscaleAccountEntity> accounts =
            accountRepository.findAllByOrderByAccountNameAsc();

        List<TailscaleDeviceSyncResponse.SyncFailure> failures =
            new ArrayList<>();

        int successfulAccounts = 0;

        int synchronizedDevices = 0;

        for (TailscaleAccountEntity account : accounts) {

            try {

                synchronizedDevices += syncDevices(

                    account.getId(),

                    removeMissing
                );

                successfulAccounts++;

            } catch (Exception exception) {

                failures.add(
                    new TailscaleDeviceSyncResponse.SyncFailure(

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

        return new TailscaleDeviceSyncResponse(

            status,

            accounts.size(),

            successfulAccounts,

            failures.size(),

            synchronizedDevices,

            failures
        );
    }

    public TailscaleDeviceResponse renameDevice(
            Long accountId,
            String deviceId,
            TailscaleDeviceNameRequest request) {

        findDevice(accountId, deviceId);

        apiClient.renameDevice(

            accountId,

            deviceId,

            request.name()
        );

        return syncDevice(accountId, deviceId);
    }

    public TailscaleDeviceResponse updateAuthorization(
            Long accountId,
            String deviceId,
            TailscaleDeviceAuthorizationRequest request) {

        findDevice(accountId, deviceId);

        apiClient.updateAuthorization(

            accountId,

            deviceId,

            request.authorized()
        );

        return syncDevice(accountId, deviceId);
    }

    public TailscaleDeviceResponse updateTags(
            Long accountId,
            String deviceId,
            TailscaleDeviceTagsRequest request) {

        findDevice(accountId, deviceId);

        apiClient.updateTags(

            accountId,

            deviceId,

            request.tags().stream().distinct().toList()
        );

        return syncDevice(accountId, deviceId);
    }

    public TailscaleDeviceResponse updateKeyExpiry(
            Long accountId,
            String deviceId,
            TailscaleDeviceKeyRequest request) {

        findDevice(accountId, deviceId);

        apiClient.updateKeyExpiry(

            accountId,

            deviceId,

            request.keyExpiryDisabled()
        );

        return syncDevice(accountId, deviceId);
    }

    public TailscaleDeviceResponse expireDeviceKey(
            Long accountId,
            String deviceId) {

        findDevice(accountId, deviceId);

        apiClient.expireDeviceKey(accountId, deviceId);

        return syncDevice(accountId, deviceId);
    }

    public TailscaleDeviceRoutesResponse getRoutes(
            Long accountId,
            String deviceId) {

        findDevice(accountId, deviceId);

        return mapper.toRoutesResponse(
            apiClient.getRoutes(accountId, deviceId)
        );
    }

    public TailscaleDeviceRoutesResponse updateRoutes(
            Long accountId,
            String deviceId,
            TailscaleDeviceRoutesRequest request) {

        findDevice(accountId, deviceId);

        TailscaleDeviceRoutesResponse current =
            getRoutes(accountId, deviceId);

        Set<String> available = new HashSet<>(
            current.advertisedRoutes()
        );

        available.addAll(current.enabledRoutes());

        if (!available.containsAll(request.routes())) {

            throw new IllegalArgumentException(
                "Only advertised or currently approved routes are allowed"
            );
        }

        apiClient.updateRoutes(

            accountId,

            deviceId,

            request.routes().stream().distinct().toList()
        );

        TailscaleDeviceRoutesResponse updated =
            getRoutes(accountId, deviceId);

        persistenceService.updateRoutes(

            accountId,

            deviceId,

            updated.advertisedRoutes(),

            updated.enabledRoutes()
        );

        return updated;
    }

    public void deleteDevice(
            Long accountId,
            String deviceId) {

        findDevice(accountId, deviceId);

        apiClient.deleteDevice(accountId, deviceId);

        persistenceService.deleteLocal(
            accountId,
            deviceId
        );
    }

    private TailscaleDeviceEntity findDevice(
            Long accountId,
            String deviceId) {

        return repository
            .findByAccountIdAndDeviceId(
                accountId,
                deviceId
            )

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Tailscale device not found"
                )
            );
    }

    private String safeError(Exception exception) {

        if (exception instanceof RestClientResponseException ex) {

            return "Tailscale API returned HTTP " +
                ex.getStatusCode().value();
        }

        return "Device synchronization failed";
    }
}