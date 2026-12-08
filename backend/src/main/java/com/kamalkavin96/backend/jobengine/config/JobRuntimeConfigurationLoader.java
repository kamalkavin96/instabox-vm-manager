package com.kamalkavin96.backend.jobengine.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.services.JobConfigurationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@Order(Ordered.HIGHEST_PRECEDENCE)
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
public class JobRuntimeConfigurationLoader
        implements ApplicationRunner {

    private final JobConfigurationService configurationService;

    @Override
    public void run(ApplicationArguments args) {

        log.info(
                "Loading persisted job engine configuration");

        configurationService.restore();

        log.info(
                "Job engine configuration initialization completed");
    }
}