package com.kamalkavin96.backend.tailscale.dto.response.dns;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record TailscaleDnsResponse(

        Long id,
        Long accountId,
        String tailnet,
        Boolean magicDnsEnabled,
        List<String> nameservers,
        List<String> searchPaths,
        Map<String, List<String>> splitDns,
        Map<String, Object> preferences,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        OffsetDateTime syncedAt
    ) {}
