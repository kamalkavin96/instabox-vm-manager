package com.kamalkavin96.backend.security.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import static org.junit.jupiter.api.Assertions.*;

class SwaggerLoginNavigationTest {
    @Test void onlyFixedUiEntryCanResumeExactlyOnce() {
        var entry = new MockHttpServletRequest("GET","/swagger-ui.html");
        entry.addParameter("redirect","https://untrusted.invalid");
        assertTrue(SwaggerLoginNavigation.entry(entry));
        var start = new MockHttpServletResponse();
        SwaggerLoginNavigation.start(entry,start);
        assertEquals(302,start.getStatus());
        assertEquals("/oauth2/authorization/google",start.getHeader("Location"));
        var callback = new MockHttpServletRequest("GET","/login/oauth2/code/google");
        callback.setSession((MockHttpSession)entry.getSession(false));
        var finish = new MockHttpServletResponse();
        assertTrue(SwaggerLoginNavigation.resume(callback,finish));
        assertEquals("/swagger-ui/index.html",finish.getHeader("Location"));
        assertFalse(SwaggerLoginNavigation.resume(callback,new MockHttpServletResponse()));
    }

    @Test void apiDocsAndNonGetRequestsDoNotTriggerLoginNavigation() {
        assertFalse(SwaggerLoginNavigation.entry(new MockHttpServletRequest("GET","/v3/api-docs")));
        assertFalse(SwaggerLoginNavigation.entry(new MockHttpServletRequest("GET","/swagger-ui/swagger-initializer.js")));
        assertFalse(SwaggerLoginNavigation.entry(new MockHttpServletRequest("POST","/swagger-ui.html")));
        assertFalse(SwaggerLoginNavigation.resume(new MockHttpServletRequest("GET","/login/oauth2/code/google"),
                new MockHttpServletResponse()));
    }
}
