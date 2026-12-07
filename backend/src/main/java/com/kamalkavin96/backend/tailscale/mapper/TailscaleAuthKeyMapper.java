package com.kamalkavin96.backend.tailscale.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.tailscale.entity.TailscaleAuthKeyEntity;
import com.kamalkavin96.backend.tailscale.dto.response.authkey.TailscaleAuthKeyResponse;

import tools.jackson.databind.JsonNode;

@Component
public class TailscaleAuthKeyMapper {

    public boolean isAuthKey(JsonNode node) {

        JsonNode create = node
            .path("capabilities")
            .path("devices")
            .path("create");

        return create.isObject() &&
            (
                create.has("reusable") ||
                create.has("ephemeral") ||
                create.has("preauthorized")
            );
    }

    public TailscaleAuthKeyEntity toEntity(
            Long accountId,
            JsonNode node) {

        if (!isAuthKey(node)) {

            throw new IllegalArgumentException(
                "The supplied credential is not a recognized auth key"
            );
        }

        String keyId = text(node, "id");

        if (keyId == null || keyId.isBlank()) {

            throw new IllegalArgumentException(
                "Auth key identifier is missing"
            );
        }

        JsonNode capabilities = node

            .path("capabilities")

            .path("devices")

            .path("create");

        TailscaleAuthKeyEntity entity =
            new TailscaleAuthKeyEntity();

        entity.setAccountId(accountId);

        entity.setKeyId(keyId);

        entity.setDescription(
            text(node, "description")
        );

        entity.setReusable(
            bool(capabilities, "reusable")
        );

        entity.setEphemeral(
            bool(capabilities, "ephemeral")
        );

        entity.setPreauthorized(
            bool(capabilities, "preauthorized")
        );

        entity.setTags(
            strings(capabilities.path("tags"))
        );

        entity.setKeyCreatedAt(
            date(node, "created")
        );

        entity.setExpiresAt(
            date(node, "expires")
        );

        entity.setRevokedAt(
            date(node, "revoked")
        );

        entity.setStatus(
            entity.getRevokedAt() != null
                ? "REVOKED"
                : "AVAILABLE"
        );

        entity.setSyncedAt(
            OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public TailscaleAuthKeyResponse toResponse(
            TailscaleAuthKeyEntity entity) {

        return new TailscaleAuthKeyResponse(

            entity.getId(),

            entity.getAccountId(),

            entity.getKeyId(),

            entity.getDescription(),

            entity.getReusable(),

            entity.getEphemeral(),

            entity.getPreauthorized(),

            entity.getTags(),

            resolveStatus(entity),

            entity.getKeyCreatedAt(),

            entity.getExpiresAt(),

            entity.getRevokedAt(),

            entity.getSyncedAt()
        );
    }

    private String resolveStatus(
            TailscaleAuthKeyEntity entity) {

        if ("REVOKED".equals(entity.getStatus())) {
            return "REVOKED";
        }

        if (entity.getExpiresAt() != null &&
                !entity.getExpiresAt().isAfter(
                    OffsetDateTime.now(ZoneOffset.UTC)
                )) {

            return "EXPIRED";
        }

        return entity.getStatus();
    }

    private String text(
            JsonNode node,
            String field) {

        JsonNode value = node.path(field);

        return value.isMissingNode() || value.isNull()
            ? null
            : value.asText();
    }

    private Boolean bool(
            JsonNode node,
            String field) {

        JsonNode value = node.path(field);

        return value.isBoolean()
            ? value.asBoolean()
            : null;
    }

    private OffsetDateTime date(
            JsonNode node,
            String field) {

        String value = text(node, field);

        if (value == null ||
                value.isBlank() ||
                value.startsWith("0001-01-01")) {

            return null;
        }

        return OffsetDateTime.parse(value);
    }

    private List<String> strings(JsonNode node) {

        List<String> values = new ArrayList<>();

        if (node.isArray()) {

            node.forEach(value -> {

                if (value.isString()) {

                    values.add(value.asText());
                }
            });
        }

        return values;
    }
}