package com.kamalkavin96.backend.tailscale.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.tailscale.entity.TailscaleDeviceEntity;
import com.kamalkavin96.backend.tailscale.dto.response.device.*;

import lombok.RequiredArgsConstructor;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
public class TailscaleDeviceMapper {

    private final ObjectMapper objectMapper;

    public TailscaleDeviceEntity toEntity(
            Long accountId,
            JsonNode node) {

        TailscaleDeviceEntity entity =
                new TailscaleDeviceEntity();

        String deviceId = text(node, "id");

        if (deviceId == null || deviceId.isBlank()) {
            throw new IllegalArgumentException(
                "Tailscale device ID is missing"
            );
        }

        entity.setAccountId(accountId);

        entity.setDeviceId(deviceId);

        entity.setNodeId(text(node, "nodeId"));

        entity.setName(text(node, "name"));

        entity.setHostname(text(node, "hostname"));

        entity.setUser(text(node, "user"));

        entity.setOs(text(node, "os"));

        entity.setClientVersion(
            text(node, "clientVersion")
        );

        entity.setAuthorized(
            bool(node, "authorized")
        );

        entity.setKeyExpiryDisabled(
            bool(node, "keyExpiryDisabled")
        );

        entity.setUpdateAvailable(
            bool(node, "updateAvailable")
        );

        entity.setIsExternal(
            bool(node, "isExternal")
        );

        entity.setBlocksIncomingConnections(
            bool(node, "blocksIncomingConnections")
        );

        List<String> addresses =
                strings(node.path("addresses"));

        entity.setAddresses(addresses);

        entity.setIpv4(
            addresses.stream()
                .filter(address -> !address.contains(":"))
                .findFirst()
                .orElse(null)
        );

        entity.setIpv6(
            addresses.stream()
                .filter(address -> address.contains(":"))
                .findFirst()
                .orElse(null)
        );

        entity.setTags(strings(node.path("tags")));

        entity.setAdvertisedRoutes(
            node.has("advertisedRoutes")
                ? strings(node.path("advertisedRoutes"))
                : null
        );

        entity.setEnabledRoutes(
            node.has("enabledRoutes")
                ? strings(node.path("enabledRoutes"))
                : null
        );

        entity.setDeviceCreatedAt(
            date(node, "created")
        );

        entity.setLastSeen(
            date(node, "lastSeen")
        );

        entity.setExpiresAt(
            date(node, "expires")
        );

        entity.setSyncedAt(
            OffsetDateTime.now(ZoneOffset.UTC)
        );

        entity.setDeviceDetails(
            objectMapper.convertValue(
                node,
                new TypeReference<Map<String, Object>>() {}
            )
        );

        return entity;
    }

    public TailscaleDeviceResponse toResponse(
            TailscaleDeviceEntity entity) {

        return new TailscaleDeviceResponse(

            entity.getId(),
            entity.getAccountId(),
            entity.getDeviceId(),
            entity.getNodeId(),
            entity.getName(),
            entity.getHostname(),
            entity.getUser(),
            entity.getOs(),
            entity.getClientVersion(),
            entity.getIpv4(),
            entity.getIpv6(),
            entity.getAuthorized(),
            entity.getKeyExpiryDisabled(),
            entity.getUpdateAvailable(),
            entity.getIsExternal(),
            entity.getBlocksIncomingConnections(),
            entity.getAddresses(),
            entity.getTags(),
            entity.getAdvertisedRoutes(),
            entity.getEnabledRoutes(),
            entity.getDeviceCreatedAt(),
            entity.getLastSeen(),
            entity.getExpiresAt(),
            entity.getSyncedAt()
        );
    }

    public TailscaleDeviceRoutesResponse toRoutesResponse(
            JsonNode node) {

        if (!node.path("advertisedRoutes").isArray()
                || !node.path("enabledRoutes").isArray()) {

            throw new IllegalStateException(
                "Invalid Tailscale routes response"
            );
        }

        return new TailscaleDeviceRoutesResponse(

            strings(node.path("advertisedRoutes")),

            strings(node.path("enabledRoutes"))
        );
    }

    private String text(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isMissingNode() || value.isNull()
                ? null
                : value.asText();
    }

    private Boolean bool(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isBoolean()
                ? value.asBoolean()
                : null;
    }

    private OffsetDateTime date(
            JsonNode node,
            String field) {

        String value = text(node, field);

        if (value == null || value.isBlank()) {
            return null;
        }

        return OffsetDateTime.parse(value);
    }

    private List<String> strings(JsonNode node) {

        List<String> result = new ArrayList<>();

        if (node.isArray()) {

            node.forEach(value -> {

                if (value.isString()) {
                    result.add(value.asText());
                }
            });
        }

        return result;
    }
}