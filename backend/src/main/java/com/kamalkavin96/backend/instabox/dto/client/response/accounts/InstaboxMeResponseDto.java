package com.kamalkavin96.backend.instabox.dto.client.response.accounts;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record InstaboxMeResponseDto(

        Long userId,
        String login,
        String name,
        String avatarUrl,
        String email,
        boolean admin,
        boolean machineMetrics,
        String orgId,
        boolean billingEnabled,
        boolean webhooksEnabled,
        boolean emailInvites,
        List<Plan> plans,
        List<AllowedSpec> allowedSpecs,
        Organization org,
        boolean inviteRequired,
        boolean activated,
        boolean manualLifecycle,
        List<Integer> idleChoicesSeconds,
        boolean resizeRestart,
        boolean macQueue,
        boolean networkPolicy,
        String termsVersion
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Plan(

                String tier,
                BigDecimal monthlyFeeUSD,
                Integer maxMachines,
                Integer maxRunning,
                Integer maxVCPUs,
                Integer maxDiskGiB
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record AllowedSpec(

                Integer vcpus,
                Integer memMiB,
                Integer persistentDiskGiB
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Organization(

                String id,
                String name,
                String tier,
                String kind
            ) {}
}
