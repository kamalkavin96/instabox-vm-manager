package com.kamalkavin96.backend.oracle.dto.request.compute;

import jakarta.validation.constraints.*;

import java.util.Map;

public record OracleInstanceCreateRequest(

        @NotBlank
        String compartmentId,

        @NotBlank
        String region,

        @NotBlank
        @Size(max = 255)
        String displayName,

        @NotBlank
        String availabilityDomain,

        String faultDomain,

        @NotBlank
        String shape,

        @Positive
        Float ocpus,

        @Positive
        Float memoryInGBs,

        @NotBlank
        String imageId,

        @NotBlank
        String subnetId,

        Boolean assignPublicIp,

        @NotBlank
        String sshPublicKey,

        @Positive
        Long bootVolumeSizeInGBs,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags

) {
}