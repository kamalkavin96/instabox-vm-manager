package com.kamalkavin96.backend.cloudflare.dto.response.zone;

import java.time.OffsetDateTime;
import java.util.List;

public record CloudflareZoneResponse(

        Long id,

        String accountId,

        String accountName,

        String zoneId,

        String name,

        String status,

        String type,

        Boolean paused,

        Long developmentMode,

        List<String> nameServers,

        List<String> originalNameServers,

        List<String> vanityNameServers,

        String originalRegistrar,

        String originalDnsHost,

        String planId,

        String planName,

        String planLegacyId,

        OffsetDateTime zoneCreatedAt,

        OffsetDateTime zoneUpdatedAt,

        OffsetDateTime zoneActivatedAt,

        OffsetDateTime syncedAt

) {
}