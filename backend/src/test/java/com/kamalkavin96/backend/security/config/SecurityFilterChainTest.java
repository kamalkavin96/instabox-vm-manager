package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import com.kamalkavin96.backend.security.service.RateLimitService;
import com.kamalkavin96.backend.security.service.AuditService;
import org.springframework.mock.web.MockHttpSession;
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
    @Autowired RateLimitService limits;
    MockMvc mvc;

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        when(keys.authenticate(VALID)).thenReturn(Optional.of(new ApiKeyPrincipal(UUID.randomUUID(),"subject",Set.of(ApiKeyScope.INVENTORY_READ))));
        when(limits.allowPeer(anyString(),anyBoolean())).thenReturn(true);
        when(limits.allowIdentity(anyString(),anyBoolean())).thenReturn(true);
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
        mvc.perform(get("/api/v1/instabox/organizations").header("X-API-Key", VALID)).andExpect(status().isOk());
        mvc.perform(post("/api/v1/instabox/organizations").header("X-API-Key", VALID)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/protected").header("X-API-Key", VALID)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/instabox/organizations").header("X-API-Key", "wrong")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/auth/session").header("X-API-Key", VALID)).andExpect(status().isForbidden());
        mvc.perform(get("/actuator/health").header("X-API-Key", VALID)).andExpect(status().isForbidden());
        when(keys.authenticate(VALID)).thenReturn(Optional.of(new ApiKeyPrincipal(UUID.randomUUID(),"subject",Set.of(ApiKeyScope.INSTABOX_MANAGE))));
        mvc.perform(post("/api/v1/instabox/organizations").header("X-API-Key", VALID)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/cloudflare/zones").header("X-API-Key", VALID)).andExpect(status().isForbidden());
    }

    @Test void swaggerRequiresOwnerButApiKeysWorkOnScopedOperations() throws Exception {
        mvc.perform(get("/swagger-ui.html").param("redirect","https://untrusted.invalid/"))
                .andExpect(status().isFound()).andExpect(redirectedUrl("/oauth2/authorization/google"));
        mvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isFound()).andExpect(redirectedUrl("/oauth2/authorization/google"));
        for (String path : new String[]{"/v3/api-docs","/v3/api-docs.yaml","/v3/api-docs/swagger-config","/swagger-ui/swagger-initializer.js"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
            mvc.perform(get(path).header("X-API-Key",VALID)).andExpect(status().isForbidden());
        }
        mvc.perform(get("/swagger-ui.html").header("X-API-Key",VALID)).andExpect(status().isForbidden());
        var admin = new SimpleGrantedAuthority("ROLE_ADMIN");
        mvc.perform(get("/swagger-ui/index.html").session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs").session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isOk());
        // A signed-in browser still tests the key's restrictions, not the owner's privileges.
        mvc.perform(post("/api/v1/instabox/organizations").header("X-API-Key",VALID)
                        .session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/instabox/organizations").header("X-API-Key","wrong")
                        .session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/instabox/organizations").header("X-API-Key",VALID))
                .andExpect(status().isOk());
    }

    @Test void quotasRejectWithRetryAfter() throws Exception {
        when(limits.allowIdentity(anyString(),eq(true))).thenReturn(false);
        mvc.perform(get("/api/v1/instabox/organizations").header("X-API-Key",VALID))
                .andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"));
        when(limits.allowPeer(anyString(),anyBoolean())).thenReturn(false);
        mvc.perform(get("/api/v1/instabox/organizations"))
                .andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"));
    }

    @Test void browserIdentityRequiresCsrfForMutations() throws Exception {
        var admin = new SimpleGrantedAuthority("ROLE_ADMIN");
        mvc.perform(get("/api/v1/protected").session(new MockHttpSession()).with(oidcLogin().authorities(admin))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/protected").session(new MockHttpSession()).with(oidcLogin().authorities(admin))).andExpect(status().isForbidden());
        var response = mvc.perform(get("/api/v1/protected").session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isOk()).andReturn().getResponse();
        var csrf = response.getCookie("XSRF-TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(csrf);
        mvc.perform(post("/api/v1/protected").session(new MockHttpSession()).with(oidcLogin().authorities(admin))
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
        @Bean HardeningProperties hardening(AuthProperties auth) {
            return new HardeningProperties(auth,false,false,"http://localhost:8080/login/oauth2/code/google",
                    "none",false,6000,600,20,120,600,90,28800,32);
        }
        @Bean ApiKeyScopePolicy policy() { return new ApiKeyScopePolicy(); }
        @Bean RateLimitService limits() { return mock(RateLimitService.class); }
        @Bean AuditService audit() { return mock(AuditService.class); }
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
        @GetMapping({"/app/login", "/api/v1/protected", "/api/v1/auth/session", "/actuator/health", "/api/v1/instabox/organizations", "/api/v1/cloudflare/zones", "/swagger-ui.html", "/swagger-ui/index.html", "/swagger-ui/swagger-initializer.js", "/v3/api-docs", "/v3/api-docs.yaml", "/v3/api-docs/swagger-config"})
        String read() { return "ok"; }
        @PostMapping({"/api/v1/protected","/api/v1/instabox/organizations"}) String write() { return "ok"; }
    }
}
