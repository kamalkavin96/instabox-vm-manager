package com.kamalkavin96.backend.security.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration(proxyBeanMethods=false)
public class SecuritySchemaCheck {
    @Bean ApplicationRunner securitySchemaReady(JdbcTemplate jdbc) {
        return args -> {
            Boolean ready=jdbc.queryForObject("""
                    SELECT to_regclass('security.users') IS NOT NULL
                       AND to_regclass('security.api_keys') IS NOT NULL
                       AND to_regclass('security.api_key_scopes') IS NOT NULL
                       AND to_regclass('security.spring_session') IS NOT NULL
                       AND to_regclass('security.spring_session_attributes') IS NOT NULL
                       AND to_regclass('security.rate_limit_windows') IS NOT NULL
                       AND to_regclass('security.audit_events') IS NOT NULL
                    """,Boolean.class);
            if (!Boolean.TRUE.equals(ready)) throw new IllegalStateException("Apply security schema migrations 001 and 002 before startup");
        };
    }
}
