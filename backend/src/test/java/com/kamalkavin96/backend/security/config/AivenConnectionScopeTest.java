package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.model.ApiKeyScope;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import java.util.Set;
import static org.junit.jupiter.api.Assertions.*;

class AivenConnectionScopeTest {
    @Test void managementScopeCannotAccessConnectionRoutes() {
        var policy = new ApiKeyScopePolicy();
        var scopes = Set.of(ApiKeyScope.AIVEN_MANAGE);
        assertFalse(policy.allows(new MockHttpServletRequest("GET", "/api/v1/aiven/services/test/connection"), scopes));
        assertFalse(policy.allows(new MockHttpServletRequest("POST", "/api/v1/aiven/services/test/connection/reveal"), scopes));
        assertTrue(policy.allows(new MockHttpServletRequest("GET", "/api/v1/aiven/services"), scopes));
        assertTrue(policy.documentedScopes("POST", "/api/v1/aiven/services/{id}/connection/reveal").isEmpty());
    }
}
