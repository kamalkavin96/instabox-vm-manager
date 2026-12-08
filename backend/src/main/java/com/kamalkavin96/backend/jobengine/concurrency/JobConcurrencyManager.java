package com.kamalkavin96.backend.jobengine.concurrency;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JobConcurrencyManager {

    private final JobEngineProperties properties;

    private final JobRuntimeConfiguration runtimeConfiguration;

    private final Map<String, Integer> providerExecutions =
            new HashMap<>();

    private int activeExecutions = 0;

    // =====================================================
    // ACQUIRE EXECUTION PERMIT
    // =====================================================

    public synchronized Optional<JobExecutionPermit> tryAcquire(
            String provider) {

        var settings =
                runtimeConfiguration.getSettings();

        if (!properties.isEnabled()
                || !settings.processorEnabled()) {

            return Optional.empty();
        }

        if (activeExecutions
                >= settings.maxConcurrentExecutions()) {

            return Optional.empty();
        }

        var providerSettings =
                settings.providers().get(provider);

        if (providerSettings == null
                || !providerSettings.enabled()) {

            return Optional.empty();
        }

        int providerActive =
                providerExecutions.getOrDefault(
                        provider,
                        0);

        if (providerActive
                >= providerSettings.maxConcurrentExecutions()) {

            return Optional.empty();
        }

        activeExecutions++;

        providerExecutions.put(
                provider,
                providerActive + 1);

        return Optional.of(

                new JobExecutionPermit(

                        provider,

                        () -> release(provider)));
    }

    // =====================================================
    // RELEASE EXECUTION PERMIT
    // =====================================================

    private synchronized void release(
            String provider) {

        int providerActive =
                providerExecutions.getOrDefault(
                        provider,
                        0);

        if (providerActive <= 0) {
            return;
        }

        activeExecutions =
                Math.max(
                        0,
                        activeExecutions - 1);

        if (providerActive == 1) {

            providerExecutions.remove(provider);

        } else {

            providerExecutions.put(
                    provider,
                    providerActive - 1);
        }
    }

    // =====================================================
    // GLOBAL EXECUTION COUNTERS
    // =====================================================

    public synchronized int getActiveExecutions() {

        return activeExecutions;
    }

    public int getMaxConcurrentExecutions() {

        return runtimeConfiguration
                .getMaxConcurrentExecutions();
    }

    public synchronized int getAvailableExecutions() {

        return Math.max(

                0,

                runtimeConfiguration
                        .getMaxConcurrentExecutions()

                        - activeExecutions);
    }

    public synchronized boolean hasAvailableCapacity() {

        return properties.isEnabled()

                && runtimeConfiguration.isProcessorEnabled()

                && activeExecutions
                        < runtimeConfiguration
                                .getMaxConcurrentExecutions();
    }

    // =====================================================
    // PROVIDER EXECUTION COUNTERS
    // =====================================================

    public synchronized int getProviderActiveExecutions(
            String provider) {

        return providerExecutions.getOrDefault(
                provider,
                0);
    }

    public synchronized int getProviderAvailableExecutions(
            String provider) {

        var settings =
                runtimeConfiguration.getSettings();

        var providerSettings =
                settings.providers().get(provider);

        if (!properties.isEnabled()
                || !settings.processorEnabled()
                || providerSettings == null
                || !providerSettings.enabled()) {

            return 0;
        }

        int globalAvailable = Math.max(

                0,

                settings.maxConcurrentExecutions()
                        - activeExecutions);

        int providerAvailable = Math.max(

                0,

                providerSettings.maxConcurrentExecutions()

                        - providerExecutions.getOrDefault(
                                provider,
                                0));

        return Math.min(
                globalAvailable,
                providerAvailable);
    }

    public synchronized Map<String, Integer>
            getProviderExecutions() {

        return Map.copyOf(providerExecutions);
    }
}