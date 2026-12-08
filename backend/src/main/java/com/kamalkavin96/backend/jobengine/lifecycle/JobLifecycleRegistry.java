package com.kamalkavin96.backend.jobengine.lifecycle;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.core.JobLifecycleHandler;

import lombok.extern.slf4j.Slf4j;

@Component
@Slf4j
public class JobLifecycleRegistry {

    private final Map<LifecycleKey, JobLifecycleHandler> handlers;

    public JobLifecycleRegistry(
            List<JobLifecycleHandler> lifecycleHandlers) {

        Map<LifecycleKey, JobLifecycleHandler> registry =
                new LinkedHashMap<>();

        for (JobLifecycleHandler handler : lifecycleHandlers) {

            String jobType = handler.getJobType();

            int jobVersion = handler.getJobVersion();

            if (jobType == null || jobType.isBlank()) {

                throw new IllegalStateException(
                        "Lifecycle handler job type is required");
            }

            if (jobVersion < 1) {

                throw new IllegalStateException(
                        "Lifecycle handler version must be positive");
            }

            LifecycleKey key =
                    new LifecycleKey(jobType, jobVersion);

            JobLifecycleHandler existing =
                    registry.putIfAbsent(key, handler);

            if (existing != null) {

                throw new IllegalStateException(
                        "Duplicate lifecycle handler: " + key);
            }

            log.info(
                    "Registered job lifecycle handler: {} version {}",
                    jobType,
                    jobVersion);
        }

        this.handlers = Map.copyOf(registry);

        log.info(
                "Registered {} job lifecycle handlers",
                handlers.size());
    }

    public Optional<JobLifecycleHandler> findHandler(
            String jobType,
            int jobVersion) {

        return Optional.ofNullable(

                handlers.get(
                        new LifecycleKey(
                                jobType,
                                jobVersion)));
    }

    public boolean exists(
            String jobType,
            int jobVersion) {

        return handlers.containsKey(
                new LifecycleKey(
                        jobType,
                        jobVersion));
    }

    public List<JobLifecycleHandler> getAllHandlers() {

        return List.copyOf(
                handlers.values());
    }

    public int count() {

        return handlers.size();
    }

    private record LifecycleKey(

            String jobType,

            int jobVersion

    ) {
    }
}