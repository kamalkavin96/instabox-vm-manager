package com.kamalkavin96.backend.jobengine.config;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(
        prefix = "job-engine",
        name = {"enabled", "sse.enabled"},
        havingValue = "true")
public class JobSseExecutorConfig {

    @Bean(
            name = "jobSseExecutor",
            destroyMethod = "shutdown")
    public ExecutorService jobSseExecutor() {

        return Executors.newThreadPerTaskExecutor(

                Thread.ofVirtual()

                        .name("job-sse-executor-", 0)

                        .factory());
    }
}