package com.kamalkavin96.backend.security.config;

import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.security.SecurityScheme;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SwaggerSecurityConfigTest {
    @Test void documentsRealAuthenticationAlternativesAndScopes() {
        var config = new SwaggerSecurityConfig();
        var policy = new ApiKeyScopePolicy();
        var read = new Operation();
        var write = new Operation();
        var ownerOnly = new Operation();
        var typedPath = new Operation();
        var api = config.infrastructureOpenAPI("IM_SESSION")
                .path("/api/v1/instabox/organizations", new PathItem().get(read).post(write))
                .path("/api/v1/auth/api-keys", new PathItem().get(ownerOnly))
                .path("/api/v1/oracle/workspace/{tenancyId}/{instanceId}", new PathItem().get(typedPath))
                .path("/api/v1/render/webhook-receiver/{owner}", new PathItem().post(new Operation()));
        config.documentAuthentication(policy).customise(api);
        var keyScheme = api.getComponents().getSecuritySchemes().get("ApiKeyAuth");
        assertEquals(SecurityScheme.Type.APIKEY, keyScheme.getType());
        assertEquals(SecurityScheme.In.HEADER, keyScheme.getIn());
        assertEquals("X-API-Key", keyScheme.getName());
        assertEquals(SecurityScheme.In.COOKIE, api.getComponents().getSecuritySchemes().get("OwnerSession").getIn());
        assertEquals("/", api.getServers().getFirst().getUrl());
        assertEquals(List.of("instabox:manage", "inventory:read"), read.getExtensions().get("x-api-key-scopes"));
        assertEquals(List.of("instabox:manage"), write.getExtensions().get("x-api-key-scopes"));
        assertEquals(List.of("oracle:manage"), typedPath.getExtensions().get("x-api-key-scopes"));
        assertEquals(2, read.getSecurity().size());
        assertTrue(read.getSecurity().get(0).containsKey("ApiKeyAuth"));
        assertTrue(read.getSecurity().get(1).containsKey("OwnerSession"));
        assertEquals(1, ownerOnly.getSecurity().size());
        assertTrue(ownerOnly.getSecurity().getFirst().containsKey("OwnerSession"));
        assertFalse(ownerOnly.getSecurity().getFirst().containsKey("ApiKeyAuth"));
        assertFalse(api.getPaths().containsKey("/api/v1/render/webhook-receiver/{owner}"));
        assertTrue(read.getResponses().containsKey("401"));
        assertTrue(read.getResponses().containsKey("403"));
        assertTrue(read.getResponses().containsKey("429"));
    }

    @Test void scopeMetadataDoesNotElevatePrivileges() {
        var policy = new ApiKeyScopePolicy();
        assertEquals(List.of("instabox:manage", "inventory:read"), policy.documentedScopes("HEAD","/api/v1/instabox/organizations"));
        assertEquals(List.of("instabox:manage"), policy.documentedScopes("GET","/api/v1/instabox/organizations/{id}"));
        assertTrue(policy.documentedScopes("TRACE","/api/v1/instabox/organizations").isEmpty());
        assertTrue(policy.documentedScopes("GET","/api/v1/auth/session").isEmpty());
        assertTrue(policy.documentedScopes("GET","/api/v1/unknown").isEmpty());
        assertEquals(List.of("amplify:manage","koyeb:manage"), policy.documentedScopes("GET","/api/v1/{provider}/apps"));
        assertEquals(List.of("amplify:manage"), policy.documentedScopes("GET","/api/v1/amplify/apps"));
        assertEquals(List.of("koyeb:manage"), policy.documentedScopes("GET","/api/v1/koyeb/apps"));
        assertTrue(policy.documentedScopes("POST","/api/v1/render/webhook-receiver/{owner}").isEmpty());
    }
}
