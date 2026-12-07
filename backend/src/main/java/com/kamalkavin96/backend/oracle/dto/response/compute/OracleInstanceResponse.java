package com.kamalkavin96.backend.oracle.dto.response.compute;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record OracleInstanceResponse(

        Long id,

        String tenancyId,

        String compartmentId,

        String instanceId,

        String region,

        String availabilityDomain,

        String faultDomain,

        String displayName,

        String shape,

        Float ocpus,

        Float memoryInGBs,

        String processorDescription,

        String lifecycleState,

        String imageId,

        String publicIp,

        String privateIp,

        String subnetId,

        String vnicId,

        Boolean networkDetailsAvailable,

        List<Map<String, Object>> vnics,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags,

        OffsetDateTime instanceCreatedAt,

        OffsetDateTime syncedAt

) {
}