package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringJUnitWebConfig(SecurityFilterChainTest.Config.class)
class SecurityFilterChainTest {
    private static final String VALID = "im_live_" + "A".repeat(43);

    @Autowired WebApplicationContext context;
    @Autowired ApiKeyService keys;
    MockMvc mvc;

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        when(keys.authenticate(VALID)).thenReturn(Optional.of("subject"));
    }

    @Test void publicShellOnlyAndProtectedResources() throws Exception {
        mvc.perform(get("/app/login")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/protected")).andExpect(status().isUnauthorized());
        mvc.perform(get("/actuator/health")).andExpect(status().isUnauthorized());
        mvc.perform(get("/ws/machines/abc/terminal")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/auth/session")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/protected")).andExpect(status().isForbidden());
    }

    @Test void machineKeysAreStatelessAndCannotManageCredentials() throws Exception {
        mvc.perform(get("/api/v1/protected").header("X-API-Key", VALID)).andExpect(status().isOk());
        mvc.perform(post("/api/v1/protected").header("X-API-Key", VALID)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/protected").header("X-API-Key", "wrong")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/auth/session").header("X-API-Key", VALID)).andExpect(status().isForbidden());
        mvc.perform(get("/actuator/health").header("X-API-Key", VALID)).andExpect(status().isForbidden());
    }

    @Test void browserIdentityRequiresCsrfForMutations() throws Exception {
        var admin = new SimpleGrantedAuthority("ROLE_ADMIN");
        mvc.perform(get("/api/v1/protected").with(oidcLogin().authorities(admin))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/protected").with(oidcLogin().authorities(admin))).andExpect(status().isForbidden());
        var response = mvc.perform(get("/api/v1/protected").with(oidcLogin().authorities(admin)))
                .andExpect(status().isOk()).andReturn().getResponse();
        var csrf = response.getCookie("XSRF-TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(csrf);
        mvc.perform(post("/api/v1/protected").with(oidcLogin().authorities(admin))
                        .cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue()))
                .andExpect(status().isOk());
    }

    @Configuration
    @EnableWebMvc
    @Import(SecurityConfig.class)
    static class Config {
        @Bean AuthProperties properties() {
            return new AuthProperties("owner@example.com", "", "http://localhost:8080");
        }
        @Bean GoogleOwnerService google() {
            var service = mock(GoogleOwnerService.class);
            when(service.allowed(any())).thenReturn(true);
            return service;
        }
        @Bean OwnerRepository owners() {
            var repository = mock(OwnerRepository.class);
            when(repository.isBound(anyString())).thenReturn(true);
            return repository;
        }
        @Bean ApiKeyService keys() { return mock(ApiKeyService.class); }
        @Bean SessionWebSocketGuard sockets() { return mock(SessionWebSocketGuard.class); }
        @Bean ClientRegistrationRepository registrations() {
            return new InMemoryClientRegistrationRepository(CommonOAuth2Provider.GOOGLE.getBuilder("google")
                    .clientId("test-client").clientSecret("test-secret").build());
        }
        @Bean TestEndpoints endpoints() { return new TestEndpoints(); }
    }

    @RestController
    static class TestEndpoints {
        @GetMapping({"/app/login", "/api/v1/protected", "/api/v1/auth/session", "/actuator/health"})
        String read() { return "ok"; }
        @PostMapping("/api/v1/protected") String write() { return "ok"; }
    }
}
