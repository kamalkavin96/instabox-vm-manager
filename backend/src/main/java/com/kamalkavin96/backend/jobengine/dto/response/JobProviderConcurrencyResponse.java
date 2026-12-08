package com.kamalkavin96.backend.jobengine.dto.response;

import lombok.Builder;

@Builder
public record JobProviderConcurrencyResponse(

        String provider,

        boolean enabled,

        int maxConcurrentExecutions,

        int activeExecutions,

        int availableExecutions,

        double utilizationPercentage,

        boolean acceptingJobs

) {
}