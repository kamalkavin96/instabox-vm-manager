package com.kamalkavin96.backend.oracle.dto.request.heatwave;

import jakarta.validation.constraints.*;

public record OracleHeatWaveCreateRequest(

        @NotBlank
        String compartmentId,

        @NotBlank
        String region,

        @NotBlank
        @Size(max = 255)
        String displayName,

        String description,
        @NotBlank
        String availabilityDomain,

        String faultDomain,
        @NotBlank
        String shapeName,

        String configurationId,
        String mysqlVersion,
        @NotBlank
        String subnetId,

        @NotBlank
        String adminUsername,

        @NotBlank
        @Size(min = 8)
        String adminPassword,

        @NotNull
        @Positive
        Integer dataStorageSizeInGBs,

        String hostnameLabel,
        Boolean highlyAvailable,
        Boolean backupEnabled
    ) {
        @Override
        public String toString() {
            return "OracleHeatWaveCreateRequest["
                    + "displayName="
                    + displayName
                    + ", region="
                    + region
                    + ", adminPassword=[REDACTED]]";
        }
}
