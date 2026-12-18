package com.kamalkavin96.backend.ssh.config;

import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@EnableConfigurationProperties(SshManagerProperties.class)
public class SshManagerConfig {}
