package com.kamalkavin96.backend.jobengine.registry;

import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobHandler;
import com.kamalkavin96.backend.jobengine.exception.JobHandlerNotFoundException;

import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
@Slf4j
public class JobHandlerRegistry {

    private record HandlerKey(
            String jobType,
            int version) {
    }

    private record RegisteredHandler(
            JobHandler handler,
            JobDefinition definition) {
    }

    private final Map<HandlerKey, RegisteredHandler> handlers;

    public JobHandlerRegistry(
            List<JobHandler> discoveredHandlers) {

        Map<HandlerKey, RegisteredHandler> registry = new HashMap<>();

        for (JobHandler handler : discoveredHandlers) {

            JobDefinition definition = handler.getDefinition();

            HandlerKey key = new HandlerKey(
                    definition.jobType(),
                    definition.version());

            RegisteredHandler registration = new RegisteredHandler(
                    handler,
                    definition);

            if (registry.putIfAbsent(
                    key,
                    registration) != null) {

                throw new IllegalStateException(
                        "Duplicate job handler: "
                                + key.jobType()
                                + ":"
                                + key.version());
            }

            log.info(
                    "Registered job handler: {}:{}, "
                            + "provider={}, steps={}, enabled={}",

                    definition.jobType(),

                    definition.version(),

                    definition.provider(),

                    definition.totalSteps(),

                    definition.enabled());
        }

        this.handlers = Map.copyOf(registry);

        log.info(
                "Job handler registry initialized. "
                        + "Total registered handlers={}",
                handlers.size());
    }

    public JobHandler getHandler(
            String jobType,
            int version) {

        return getRegistration(
                jobType,
                version).handler();
    }

    public JobDefinition getDefinition(
            String jobType,
            int version) {

        return getRegistration(
                jobType,
                version).definition();
    }

    public JobDefinition getLatestDefinition(
            String jobType) {

        return handlers.values()

                .stream()

                .map(RegisteredHandler::definition)

                .filter(definition -> definition.jobType().equals(jobType))

                .filter(JobDefinition::enabled)

                .filter(
                        JobDefinition::isSupportedExecutionType)

                .max(
                        Comparator.comparingInt(
                                JobDefinition::version))

                .orElseThrow(() -> new JobHandlerNotFoundException(
                        jobType,
                        0));
    }

    public JobDefinition resolveDefinition(
            String jobType,
            Integer version) {

        if (version == null) {

            return getLatestDefinition(jobType);
        }

        return getDefinition(jobType, version);
    }

    public boolean exists(
            String jobType,
            int version) {

        return handlers.containsKey(
                new HandlerKey(jobType, version));
    }

    public Optional<JobDefinition> findDefinition(
            String jobType,
            int version) {

        return Optional.ofNullable(
                handlers.get(
                        new HandlerKey(
                                jobType,
                                version)))
                .map(RegisteredHandler::definition);
    }

    public List<JobDefinition> getAllDefinitions() {

        return handlers.values()

                .stream()

                .map(RegisteredHandler::definition)

                .sorted(
                        Comparator
                                .comparing(
                                        JobDefinition::provider)
                                .thenComparing(
                                        JobDefinition::jobType)
                                .thenComparingInt(
                                        JobDefinition::version))

                .toList();
    }

    public List<JobDefinition> getDefinitionsByProvider(
            String provider) {

        return getAllDefinitions()

                .stream()

                .filter(definition -> definition.provider()
                        .equalsIgnoreCase(provider))

                .toList();
    }

    public Collection<String> getProviders() {

        return handlers.values()

                .stream()

                .map(RegisteredHandler::definition)

                .map(JobDefinition::provider)

                .distinct()

                .sorted()

                .toList();
    }

    public int count() {

        return handlers.size();
    }

    private RegisteredHandler getRegistration(
            String jobType,
            int version) {

        RegisteredHandler registration = handlers.get(
                new HandlerKey(jobType, version));

        if (registration == null) {

            throw new JobHandlerNotFoundException(
                    jobType,
                    version);
        }

        return registration;
    }
}