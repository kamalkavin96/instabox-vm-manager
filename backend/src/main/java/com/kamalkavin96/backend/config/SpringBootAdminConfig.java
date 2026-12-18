package com.kamalkavin96.backend.config;

import de.codecentric.boot.admin.server.config.EnableAdminServer;

import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@EnableAdminServer
public class SpringBootAdminConfig {}
