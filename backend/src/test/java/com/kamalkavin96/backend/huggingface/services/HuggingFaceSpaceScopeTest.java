package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.security.config.ApiKeyScopePolicy;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import static org.junit.jupiter.api.Assertions.*;

class HuggingFaceSpaceScopeTest {
    @Test void managementScopeRequiredForEnvironmentAndLogs() {
        var policy = new ApiKeyScopePolicy();
        var base = "/api/v1/huggingface/spaces/account/abc/owner/space";
        for (String path : new String[]{"/environment", "/environment/bulk", "/logs/build", "/logs/run"}) {
            String method = path.endsWith("/bulk") ? "POST" : "GET";
            var request = new MockHttpServletRequest(method, base + path);
            assertTrue(policy.allows(request, Set.of(ApiKeyScope.HUGGINGFACE_MANAGE)));
            assertFalse(policy.allows(request, Set.of(ApiKeyScope.INVENTORY_READ)));
            assertFalse(policy.allows(request, Set.of()));
        }
    }
}
