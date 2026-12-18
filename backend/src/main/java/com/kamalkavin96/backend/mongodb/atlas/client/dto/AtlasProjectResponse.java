package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.Instant;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasProjectResponse(

        String id,
        String name,
        String orgId,
        Long clusterCount,
        Instant created,
        Boolean withDefaultAlertsSettings,
        String regionUsageRestrictions,
        List<Tag> tags,
        List<AtlasLinkResponse> links
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Tag(

                String key,
                String value
            ) {}
}
