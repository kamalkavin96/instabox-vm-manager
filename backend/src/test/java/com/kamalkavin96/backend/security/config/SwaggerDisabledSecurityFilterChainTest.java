package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.service.RateLimitService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(SecurityFilterChainTest.Config.class)
@TestPropertySource(properties="springdoc.swagger-ui.enabled=false")
class SwaggerDisabledSecurityFilterChainTest {
    @Autowired WebApplicationContext context;
    @Autowired RateLimitService limits;

    @Test void disabledDocumentationCannotBeOpenedEvenByOwner() throws Exception {
        when(limits.allowPeer(anyString(),anyBoolean())).thenReturn(true);
        when(limits.allowIdentity(anyString(),anyBoolean())).thenReturn(true);
        var mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var admin=new SimpleGrantedAuthority("ROLE_ADMIN");
        mvc.perform(get("/swagger-ui.html")).andExpect(status().isUnauthorized());
        mvc.perform(get("/swagger-ui/index.html").session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/v3/api-docs").session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/instabox/organizations").session(new MockHttpSession()).with(oidcLogin().authorities(admin)))
                .andExpect(status().isOk());
    }
}
