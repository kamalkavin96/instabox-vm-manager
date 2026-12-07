package com.kamalkavin96.backend.tailscale.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.tailscale.entity.TailscaleDnsEntity;
import com.kamalkavin96.backend.tailscale.dto.response.dns.TailscaleDnsResponse;

import lombok.RequiredArgsConstructor;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
public class TailscaleDnsMapper {

    private final ObjectMapper objectMapper;

    public TailscaleDnsEntity toEntity(

            Long accountId,

            String tailnet,

            JsonNode nameservers,

            JsonNode preferences,

            JsonNode searchPaths,

            JsonNode splitDns) {

        TailscaleDnsEntity entity =
            new TailscaleDnsEntity();

        entity.setAccountId(accountId);

        entity.setTailnet(tailnet);

        entity.setNameservers(
            toStringList(nameservers.path("dns"))
        );

        entity.setSearchPaths(
            toStringList(searchPaths.path("searchPaths"))
        );

        JsonNode magicDns =
            preferences.path("magicDNS");

        if (!magicDns.isBoolean()) {

            throw new IllegalStateException(
                "Missing MagicDNS preference"
            );
        }

        entity.setMagicDnsEnabled(
            magicDns.asBoolean()
        );

        entity.setPreferences(
            objectMapper.convertValue(
                preferences,
                new TypeReference<Map<String, Object>>() {}
            )
        );

        entity.setSplitDns(
            toSplitDns(splitDns)
        );

        entity.setSyncedAt(
            OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public TailscaleDnsResponse toResponse(
            TailscaleDnsEntity entity) {

        return new TailscaleDnsResponse(

            entity.getId(),

            entity.getAccountId(),

            entity.getTailnet(),

            entity.getMagicDnsEnabled(),

            entity.getNameservers(),

            entity.getSearchPaths(),

            entity.getSplitDns(),

            entity.getPreferences(),

            entity.getCreatedAt(),

            entity.getUpdatedAt(),

            entity.getSyncedAt()
        );
    }

    private List<String> toStringList(JsonNode node) {

        if (!node.isArray()) {

            throw new IllegalStateException(
                "Expected DNS string array"
            );
        }

        List<String> values = new ArrayList<>();

        node.forEach(value -> {

            if (!value.isString()) {

                throw new IllegalStateException(
                    "Invalid DNS array value"
                );
            }

            values.add(value.asText());
        });

        return values;
    }

    private Map<String, List<String>> toSplitDns(
            JsonNode node) {

        if (!node.isObject()) {

            throw new IllegalStateException(
                "Invalid split DNS configuration"
            );
        }

        Map<String, List<String>> result =
            new LinkedHashMap<>();

        node.properties().forEach(entry -> {

            result.put(
                entry.getKey(),
                toStringList(entry.getValue())
            );
        });

        return result;
    }
}