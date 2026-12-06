package com.kamalkavin96.backend.cloudflare.dto.response.dns;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record CloudflareDnsRecordResponse(

        Long id,

        String accountId,

        String zoneId,

        String zoneName,

        String recordId,

        String name,

        String type,

        String content,

        Integer ttl,

        Boolean proxied,

        Boolean proxiable,

        Integer priority,

        String comment,

        List<String> tags,

        Map<String, Object> data,

        Map<String, Object> settings,

        OffsetDateTime recordCreatedAt,

        OffsetDateTime recordUpdatedAt,

        OffsetDateTime syncedAt

) {
}