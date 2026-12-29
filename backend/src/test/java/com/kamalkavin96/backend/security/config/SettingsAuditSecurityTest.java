package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.application.settings.audit.controller.SecurityAuditSettingsController;
import com.kamalkavin96.backend.application.settings.audit.service.SecurityAuditSettingsService;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import com.kamalkavin96.backend.security.service.RateLimitService;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import jakarta.servlet.http.Cookie;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringJUnitWebConfig({SecurityFilterChainTest.Config.class, SettingsAuditSecurityTest.Config.class})
class SettingsAuditSecurityTest {
    private static final String PATH = "/api/v1/auth/audit/clear";
    private static final String KEY = "im_live_" + "A".repeat(43);
    @Autowired WebApplicationContext context;
    @Autowired RateLimitService limits;
    @Autowired ApiKeyService keys;
    @Autowired SecurityAuditSettingsService service;
    MockMvc mvc;

    @BeforeEach void setup() {
        reset(service);
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        when(limits.allowPeer(anyString(), anyBoolean())).thenReturn(true);
        when(limits.allowIdentity(anyString(), anyBoolean())).thenReturn(true);
        when(keys.authenticate(KEY)).thenReturn(Optional.of(new ApiKeyPrincipal(
                UUID.randomUUID(), "owner-1", Set.of(ApiKeyScope.INSTABOX_MANAGE))));
    }

    @Test void deniesAnonymousApiKeyAndMissingCsrf() throws Exception {
        mvc.perform(post(PATH)).andExpect(status().isForbidden());
        mvc.perform(post(PATH).header("X-API-Key", KEY)).andExpect(status().isForbidden());
        mvc.perform(post(PATH).session(new MockHttpSession())
                .with(oidcLogin().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isForbidden());
        // Use the actual SPA cookie/header flow for every authenticated
        // mutation. MockMvc's csrf() postprocessor replaces the filter's token
        // repository and can prevent subsequent requests from issuing cookies.
        var session = new MockHttpSession();
        var admin = new SimpleGrantedAuthority("ROLE_ADMIN");
        var csrfCookie = csrfCookieFor(session);
        mvc.perform(post(PATH).session(session)
                .with(oidcLogin().authorities(admin).idToken(token -> token.subject("owner-1")))
                .cookie(csrfCookie).header("X-XSRF-TOKEN", "invalid-token"))
                .andExpect(status().isForbidden());
        mvc.perform(post(PATH).session(session)
                .with(oidcLogin().authorities(new SimpleGrantedAuthority("ROLE_USER"))
                        .idToken(token -> token.subject("owner-1")))
                .cookie(csrfCookie).header("X-XSRF-TOKEN", csrfCookie.getValue()))
                .andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }

    private Cookie csrfCookieFor(MockHttpSession session) throws Exception {
        var admin = new SimpleGrantedAuthority("ROLE_ADMIN");
        // Fetch a fresh token through the application's real browser chain.
        var response = mvc.perform(get("/api/v1/protected").session(session)
                        .with(oidcLogin().authorities(admin).idToken(token -> token.subject("owner-1"))))
                .andExpect(status().isOk()).andReturn().getResponse();
        Cookie cookie = response.getCookie("XSRF-TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(cookie, "SPA must issue an XSRF-TOKEN cookie");
        return cookie;
    }

    @Test void administratorWithCsrfUsesAuthenticatedSubjectOnly() throws Exception {
        when(service.clearForOwner("owner-1")).thenReturn(3);
        var session = new MockHttpSession();
        var admin = new SimpleGrantedAuthority("ROLE_ADMIN");
        var csrfCookie = csrfCookieFor(session);
        mvc.perform(post(PATH).param("subject", "other-owner").session(session)
                .with(oidcLogin().authorities(admin).idToken(token -> token.subject("owner-1")))
                .cookie(csrfCookie).header("X-XSRF-TOKEN", csrfCookie.getValue()))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.deleted").value(3));
        verify(service).clearForOwner("owner-1");
    }

    @Configuration
    static class Config {
        @Bean SecurityAuditSettingsService securityAuditSettingsService() {
            return mock(SecurityAuditSettingsService.class);
        }
        @Bean SecurityAuditSettingsController securityAuditSettingsController(SecurityAuditSettingsService service) {
            return new SecurityAuditSettingsController(service);
        }
    }
}
