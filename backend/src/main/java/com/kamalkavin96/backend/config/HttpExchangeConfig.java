package com.kamalkavin96.backend.config;

import org.springframework.boot.actuate.web.exchanges
        .InMemoryHttpExchangeRepository;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class HttpExchangeConfig {

    @Bean
    public InMemoryHttpExchangeRepository httpExchangeRepository() {

        var repository = new InMemoryHttpExchangeRepository();

        repository.setCapacity(200);

        return repository;
    }
}