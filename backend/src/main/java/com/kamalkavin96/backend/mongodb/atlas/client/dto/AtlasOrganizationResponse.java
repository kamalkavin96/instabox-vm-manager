package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasOrganizationResponse(

        String id,
        String name,
        @JsonProperty("isDeleted")
        Boolean isDeleted,

        Boolean skipDefaultAlertsSettings,
        List<AtlasLinkResponse> links
    ) {
        public boolean deleted() {
            return Boolean.TRUE.equals(isDeleted);
        }
}
