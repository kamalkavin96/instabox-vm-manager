package com.kamalkavin96.backend.jobengine.configuration;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;

@Component
public class JobRuntimeConfiguration {

    private final JobRuntimeSettings defaults;

    private final AtomicReference<JobRuntimeSettings> settings;

    public JobRuntimeConfiguration(
            JobEngineProperties properties) {

        Map<String, JobRuntimeSettings.ProviderSettings>
                providers = new HashMap<>();

        properties.getProviders().forEach((name, provider) -> {

            providers.put(

                    name,

                    JobRuntimeSettings.ProviderSettings.builder()

                            .enabled(provider.isEnabled())

                            .maxConcurrentExecutions(
                                    provider.getMaxConcurrentExecutions())

                            .build());
        });

        this.defaults = JobRuntimeSettings.builder()

                .processorEnabled(
                        properties.getProcessor().isEnabled())

                .maxConcurrentExecutions(
                        properties.getProcessor()
                                .getMaxConcurrentExecutions())

                .retryEnabled(
                        properties.getRetry().isEnabled())

                .recoveryEnabled(
                        properties.getRecovery().isEnabled())

                .kafkaConcurrency(
                        properties.getKafka().getConcurrency())

                .providers(providers)

                .build();

        this.settings = new AtomicReference<>(defaults);
    }

    public JobRuntimeSettings getSettings() {

        return settings.get();
    }

    public JobRuntimeSettings getDefaults() {

        return defaults;
    }

    public void replace(JobRuntimeSettings updatedSettings) {

        settings.set(updatedSettings);
    }

    public boolean isProcessorEnabled() {

        return settings.get().processorEnabled();
    }

    public int getMaxConcurrentExecutions() {

        return settings.get().maxConcurrentExecutions();
    }

    public boolean isRetryEnabled() {

        return settings.get().retryEnabled();
    }

    public boolean isRecoveryEnabled() {

        return settings.get().recoveryEnabled();
    }

    public int getKafkaConcurrency() {

        return settings.get().kafkaConcurrency();
    }

    public Map<String, JobRuntimeSettings.ProviderSettings>
            getProviders() {

        return settings.get().providers();
    }

    public JobRuntimeSettings.ProviderSettings getProvider(
            String provider) {

        return settings.get().providers().get(provider);
    }

    public boolean isProviderEnabled(String provider) {

        var configuration = getProvider(provider);

        return configuration != null
                && configuration.enabled();
    }
}