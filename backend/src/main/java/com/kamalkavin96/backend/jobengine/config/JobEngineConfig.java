package com.kamalkavin96.backend.jobengine.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import org.springframework.context.annotation.Configuration;

import org.springframework.kafka.annotation.EnableKafka;

import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@EnableKafka
@EnableScheduling
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true", matchIfMissing = true)
public class JobEngineConfig {
}