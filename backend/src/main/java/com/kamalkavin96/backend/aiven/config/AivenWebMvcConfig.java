package com.kamalkavin96.backend.aiven.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.kamalkavin96.backend.aiven.security.AivenManagementInterceptor;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class AivenWebMvcConfig implements WebMvcConfigurer {

    private final AivenManagementInterceptor managementInterceptor;

    @Override
    public void addInterceptors(
            InterceptorRegistry registry) {

        registry.addInterceptor(managementInterceptor)

                .addPathPatterns(
                        "/api/v1/aiven/**");
    }
}