package com.kamalkavin96.backend.aiven.config;

import com.kamalkavin96.backend.aiven.security.AivenManagementInterceptor;

import lombok.RequiredArgsConstructor;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@RequiredArgsConstructor
public class AivenWebMvcConfig implements WebMvcConfigurer {
    private final AivenManagementInterceptor managementInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(managementInterceptor).addPathPatterns("/api/v1/aiven/**");
    }
}
