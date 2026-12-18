package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasFlexClusterResponse(

        String id,
        String groupId,
        String name,
        String clusterType,
        String stateName,
        @JsonProperty("mongoDBVersion")
        String mongoDbVersion,

        String versionReleaseSystem,
        String databaseEdition,
        Boolean terminationProtectionEnabled,
        Instant createDate,
        ProviderSettings providerSettings,
        BackupSettings backupSettings,
        AtlasConnectionStringsResponse connectionStrings,
        List<AtlasClusterResponse.Tag> tags,
        List<AtlasLinkResponse> links
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record ProviderSettings(

                String providerName,
                String backingProviderName,
                String regionName,
                @JsonProperty("diskSizeGB")
                Double diskSizeGb
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record BackupSettings(

                Boolean enabled
            ) {}

        @Override
        public String toString() {
            return "AtlasFlexClusterResponse{"
                    + "id="
                    + id
                    + ", groupId="
                    + groupId
                    + ", name="
                    + name
                    + ", stateName="
                    + stateName
                    + '}';
        }
}
