package com.kamalkavin96.backend.jobengine.configuration;

import java.util.Map;

import lombok.Builder;

@Builder(toBuilder = true)
public record JobRuntimeSettings(

        boolean processorEnabled,

        int maxConcurrentExecutions,

        boolean retryEnabled,

        boolean recoveryEnabled,

        int kafkaConcurrency,

        Map<String, ProviderSettings> providers

) {

    public JobRuntimeSettings {

        providers = Map.copyOf(providers);
    }

    @Builder(toBuilder = true)
    public record ProviderSettings(

            boolean enabled,

            int maxConcurrentExecutions

    ) {
    }
}