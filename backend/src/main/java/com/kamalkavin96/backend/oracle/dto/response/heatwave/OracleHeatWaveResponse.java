package com.kamalkavin96.backend.oracle.dto.response.heatwave;

import java.time.OffsetDateTime;
import java.util.Map;

public record OracleHeatWaveResponse(

        Long id,

        String tenancyId,

        String compartmentId,

        String dbSystemId,

        String region,

        String displayName,

        String description,

        String lifecycleState,

        String lifecycleDetails,

        String shapeName,

        String mysqlVersion,

        String availabilityDomain,

        String faultDomain,

        String configurationId,

        String subnetId,

        String hostnameLabel,

        String ipAddress,

        Integer port,

        Integer portX,

        Integer dataStorageSizeInGBs,

        Boolean highlyAvailable,

        Boolean heatWaveClusterAttached,

        Boolean backupEnabled,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags,

        OffsetDateTime dbCreatedAt,

        OffsetDateTime dbUpdatedAt,

        OffsetDateTime syncedAt

) {
}