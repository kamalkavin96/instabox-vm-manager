package com.kamalkavin96.backend.jobengine.services;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeSettings;
import com.kamalkavin96.backend.jobengine.dto.request.*;
import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.processor.JobDispatchSignal;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
public class JobConfigurationService {

    private final JobRuntimeConfiguration runtimeConfiguration;

    private final JobConfigurationPersistenceService persistenceService;

    private final JobKafkaManagementService kafkaManagementService;

    private final JobDispatchSignal dispatchSignal;

    private final JobSseEventPublisher sseEventPublisher;

    // =====================================================
    // GET CONFIGURATION
    // =====================================================

    public JobRuntimeSettings getConfiguration() {

        return runtimeConfiguration.getSettings();
    }

    // =====================================================
    // GET PROVIDERS
    // =====================================================

    public Map<String, JobRuntimeSettings.ProviderSettings>
            getProviders() {

        return runtimeConfiguration.getProviders();
    }

    // =====================================================
    // GET PROVIDER
    // =====================================================

    public JobRuntimeSettings.ProviderSettings getProvider(
            String provider) {

        var configuration =
                runtimeConfiguration.getProvider(provider);

        if (configuration == null) {

            throw new JobEngineException(
                    "PROVIDER_NOT_FOUND",
                    "Unknown provider: " + provider);
        }

        return configuration;
    }

    // =====================================================
    // UPDATE PROCESSOR
    // =====================================================

    public synchronized JobRuntimeSettings updateProcessor(
            JobProcessorConfigRequest request,
            String updatedBy) {

        Map<String, Object> overrides =
                persistenceService.loadOverrides();

        if (request.enabled() != null) {

            overrides.put(
                    "processorEnabled",
                    request.enabled());
        }

        if (request.maxConcurrentExecutions() != null) {

            overrides.put(
                    "maxConcurrentExecutions",
                    validateConcurrency(
                            request.maxConcurrentExecutions(),
                            1000));
        }

        return persistAndApply(
                overrides,
                updatedBy,
                "PROCESSOR",
                null);
    }

    // =====================================================
    // UPDATE PROVIDER
    // =====================================================

    public synchronized JobRuntimeSettings.ProviderSettings
            updateProvider(
                    String provider,
                    JobProviderConfigRequest request,
                    String updatedBy) {

        getProvider(provider);

        Map<String, Object> overrides =
                persistenceService.loadOverrides();

        Map<String, Object> providers =
                mutableMap(overrides.get("providers"));

        Map<String, Object> providerOverrides =
                mutableMap(providers.get(provider));

        if (request.enabled() != null) {

            providerOverrides.put(
                    "enabled",
                    request.enabled());
        }

        if (request.maxConcurrentExecutions() != null) {

            providerOverrides.put(
                    "maxConcurrentExecutions",
                    validateConcurrency(
                            request.maxConcurrentExecutions(),
                            1000));
        }

        providers.put(
                provider,
                providerOverrides);

        overrides.put(
                "providers",
                providers);

        persistAndApply(
                overrides,
                updatedBy,
                "PROVIDER",
                provider);

        return getProvider(provider);
    }

    // =====================================================
    // UPDATE RETRY
    // =====================================================

    public synchronized JobRuntimeSettings updateRetry(
            JobRetryConfigRequest request,
            String updatedBy) {

        Map<String, Object> overrides =
                persistenceService.loadOverrides();

        overrides.put(
                "retryEnabled",
                Objects.requireNonNull(request.enabled()));

        return persistAndApply(
                overrides,
                updatedBy,
                "RETRY",
                null);
    }

    // =====================================================
    // UPDATE RECOVERY
    // =====================================================

    public synchronized JobRuntimeSettings updateRecovery(
            JobRecoveryConfigRequest request,
            String updatedBy) {

        Map<String, Object> overrides =
                persistenceService.loadOverrides();

        overrides.put(
                "recoveryEnabled",
                Objects.requireNonNull(request.enabled()));

        return persistAndApply(
                overrides,
                updatedBy,
                "RECOVERY",
                null);
    }

    // =====================================================
    // UPDATE KAFKA
    // =====================================================

    public synchronized JobRuntimeSettings updateKafka(
            JobKafkaConfigRequest request,
            String updatedBy) {

        Map<String, Object> overrides =
                persistenceService.loadOverrides();

        overrides.put(
                "kafkaConcurrency",
                validateConcurrency(
                        request.concurrency(),
                        32));

        return persistAndApply(
                overrides,
                updatedBy,
                "KAFKA",
                null);
    }

    // =====================================================
    // RESET CONFIGURATION
    // =====================================================

    public synchronized JobRuntimeSettings reset(
            String updatedBy) {

        return persistAndApply(
                new HashMap<>(),
                updatedBy,
                "RESET",
                null);
    }

    // =====================================================
    // RESTORE PERSISTED CONFIGURATION
    // =====================================================

    public synchronized void restore() {

        Map<String, Object> overrides =
                persistenceService.loadOverrides();

        JobRuntimeSettings effective =
                buildEffectiveConfiguration(overrides);

        applyConfiguration(effective);

        log.info(
                "Job engine runtime configuration restored: "
                        + "maxExecutions={}, kafkaConcurrency={}",
                effective.maxConcurrentExecutions(),
                effective.kafkaConcurrency());

        // Startup restoration does not need an SSE event.
        // New frontend connections load the current configuration.
    }

    // =====================================================
    // PERSIST AND APPLY
    // =====================================================

    private JobRuntimeSettings persistAndApply(
            Map<String, Object> overrides,
            String updatedBy,
            String configurationType,
            String provider) {

        JobRuntimeSettings effective =
                buildEffectiveConfiguration(overrides);

        /*
         * Persist desired configuration first.
         * The persistence transaction must commit
         * before applying runtime configuration.
         */

        persistenceService.saveOverrides(
                overrides,
                updatedBy);

        try {

            applyConfiguration(effective);

        } catch (RuntimeException exception) {

            log.error(
                    "Configuration persisted but runtime application failed",
                    exception);

            throw new JobEngineException(
                    "CONFIGURATION_APPLY_FAILED",
                    "Configuration was persisted but could not be "
                            + "fully applied. Check Kafka listener status.",
                    exception);
        }

        log.info(
                "Job engine configuration updated: "
                        + "type={}, provider={}, updatedBy={}",
                configurationType,
                provider,
                updatedBy);

        // Publish only after successful runtime application.

        publishConfigurationUpdated(
                effective,
                configurationType,
                provider);

        return effective;
    }

    // =====================================================
    // APPLY RUNTIME CONFIGURATION
    // =====================================================

    private void applyConfiguration(
            JobRuntimeSettings effective) {

        int actualKafkaConcurrency =
                kafkaManagementService.getConcurrency();

        if (actualKafkaConcurrency
                != effective.kafkaConcurrency()) {

            kafkaManagementService.updateConcurrency(
                    effective.kafkaConcurrency());
        }

        runtimeConfiguration.replace(effective);

        dispatchSignal.signal();
    }

    // =====================================================
    // BUILD EFFECTIVE CONFIGURATION
    // =====================================================

    private JobRuntimeSettings buildEffectiveConfiguration(
            Map<String, Object> overrides) {

        JobRuntimeSettings defaults =
                runtimeConfiguration.getDefaults();

        Map<String, JobRuntimeSettings.ProviderSettings>
                providers = new HashMap<>(
                        defaults.providers());

        Map<String, Object> providerOverrides =
                mutableMap(overrides.get("providers"));

        providerOverrides.forEach((name, value) -> {

            var defaultProvider = providers.get(name);

            if (defaultProvider == null) {

                log.warn(
                        "Ignoring unknown persisted provider: {}",
                        name);

                return;
            }

            Map<String, Object> config =
                    mutableMap(value);

            providers.put(
                    name,
                    JobRuntimeSettings.ProviderSettings.builder()

                            .enabled(booleanValue(
                                    config,
                                    "enabled",
                                    defaultProvider.enabled()))

                            .maxConcurrentExecutions(integerValue(
                                    config,
                                    "maxConcurrentExecutions",
                                    defaultProvider
                                            .maxConcurrentExecutions(),
                                    1000))

                            .build());
        });

        return JobRuntimeSettings.builder()

                .processorEnabled(booleanValue(
                        overrides,
                        "processorEnabled",
                        defaults.processorEnabled()))

                .maxConcurrentExecutions(integerValue(
                        overrides,
                        "maxConcurrentExecutions",
                        defaults.maxConcurrentExecutions(),
                        1000))

                .retryEnabled(booleanValue(
                        overrides,
                        "retryEnabled",
                        defaults.retryEnabled()))

                .recoveryEnabled(booleanValue(
                        overrides,
                        "recoveryEnabled",
                        defaults.recoveryEnabled()))

                .kafkaConcurrency(integerValue(
                        overrides,
                        "kafkaConcurrency",
                        defaults.kafkaConcurrency(),
                        32))

                .providers(providers)

                .build();
    }

    // =====================================================
    // SSE CONFIGURATION UPDATED
    // =====================================================

    private void publishConfigurationUpdated(
            JobRuntimeSettings effective,
            String configurationType,
            String provider) {

        try {

            Map<String, Object> payload = new HashMap<>();

            payload.put(
                    "configurationType",
                    configurationType);

            payload.put(
                    "provider",
                    provider);

            payload.put(
                    "processorEnabled",
                    effective.processorEnabled());

            payload.put(
                    "maxConcurrentExecutions",
                    effective.maxConcurrentExecutions());

            payload.put(
                    "retryEnabled",
                    effective.retryEnabled());

            payload.put(
                    "recoveryEnabled",
                    effective.recoveryEnabled());

            payload.put(
                    "kafkaConcurrency",
                    effective.kafkaConcurrency());

            payload.put("refreshRequired", true);

            if (provider != null) {

                var providerSettings =
                        effective.providers().get(provider);

                if (providerSettings != null) {

                    payload.put(
                            "providerEnabled",
                            providerSettings.enabled());

                    payload.put(
                            "providerMaxConcurrentExecutions",
                            providerSettings.maxConcurrentExecutions());
                }
            }

            sseEventPublisher.publish(
                    JobSseEventType.CONFIGURATION_UPDATED,
                    null,
                    provider,
                    null,
                    null,
                    payload);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish configuration SSE event: type={}",
                    configurationType,
                    exception);
        }
    }

    // =====================================================
    // VALIDATE CONCURRENCY
    // =====================================================

    private int validateConcurrency(
            Integer value,
            int maximum) {

        if (value == null
                || value < 1
                || value > maximum) {

            throw new JobEngineException(
                    "INVALID_CONCURRENCY",
                    "Concurrency must be between 1 and "
                            + maximum);
        }

        return value;
    }

    // =====================================================
    // INTEGER CONFIGURATION VALUE
    // =====================================================

    private int integerValue(
            Map<String, Object> map,
            String key,
            int defaultValue,
            int maximum) {

        Object value = map.get(key);

        if (value == null) {

            return validateConcurrency(
                    defaultValue,
                    maximum);
        }

        if (!(value instanceof Number number)) {

            throw new JobEngineException(
                    "INVALID_CONFIGURATION_VALUE",
                    "Expected numeric value for: " + key);
        }

        double numericValue = number.doubleValue();

        if (!Double.isFinite(numericValue)
                || numericValue != Math.rint(numericValue)
                || numericValue < 1
                || numericValue > maximum) {

            throw new JobEngineException(
                    "INVALID_CONFIGURATION_VALUE",
                    "Invalid concurrency value for: " + key);
        }

        return validateConcurrency(
                number.intValue(),
                maximum);
    }

    // =====================================================
    // BOOLEAN CONFIGURATION VALUE
    // =====================================================

    private boolean booleanValue(
            Map<String, Object> map,
            String key,
            boolean defaultValue) {

        Object value = map.get(key);

        if (value == null) {
            return defaultValue;
        }

        if (!(value instanceof Boolean result)) {

            throw new JobEngineException(
                    "INVALID_CONFIGURATION_VALUE",
                    "Expected boolean value for: " + key);
        }

        return result;
    }

    // =====================================================
    // MUTABLE MAP
    // =====================================================

    private Map<String, Object> mutableMap(Object value) {

        Map<String, Object> result = new HashMap<>();

        if (value instanceof Map<?, ?> map) {

            map.forEach((key, item) -> {

                if (key instanceof String stringKey) {

                    result.put(stringKey, item);
                }
            });
        }

        return result;
    }
}