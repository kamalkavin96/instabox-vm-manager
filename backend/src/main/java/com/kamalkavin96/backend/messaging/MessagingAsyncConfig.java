package com.kamalkavin96.backend.messaging;

import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MessagingAsyncConfig {

    @Bean(name = "eventConsumerExecutor")
    public Executor eventConsumerExecutor() {
        return Executors.newVirtualThreadPerTaskExecutor();
    }
}