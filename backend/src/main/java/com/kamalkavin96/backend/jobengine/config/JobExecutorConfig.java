package com.kamalkavin96.backend.jobengine.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;

@Configuration
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true", matchIfMissing = true)
public class JobExecutorConfig {

    @Bean(name = "centralJobExecutor", destroyMethod = "shutdown")
    public ExecutorService centralJobExecutor() {

        ThreadFactory threadFactory = Thread
                .ofVirtual()
                .name("job-engine-executor-", 0)
                .factory();

        return Executors.newThreadPerTaskExecutor(
                threadFactory);
    }
}