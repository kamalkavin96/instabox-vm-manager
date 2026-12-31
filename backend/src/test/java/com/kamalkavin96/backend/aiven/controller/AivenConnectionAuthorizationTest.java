package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.request.AivenConnectionRevealRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionRevealResponse;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.service.AivenConnectionDetailsService;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AivenConnectionAuthorizationTest {
    private final AivenConnectionDetailsService service = mock(AivenConnectionDetailsService.class);
    private final AivenConnectionDetailsController controller = new AivenConnectionDetailsController(service);
    private final UUID id = UUID.randomUUID();

    @Test void apiKeyCannotRevealEvenWithAdminAuthority() {
        var key = new ApiKeyPrincipal(UUID.randomUUID(), "owner", Set.of(ApiKeyScope.AIVEN_MANAGE));
        var auth = UsernamePasswordAuthenticationToken.authenticated(key, "redacted", List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        var response = new MockHttpServletResponse();
        assertEquals(AivenErrorCode.ACCESS_DENIED,
                assertThrows(AivenException.class, () -> controller.reveal(id, new AivenConnectionRevealRequest("password"), auth, response)).getErrorCode());
        assertEquals("no-store", response.getHeader("Cache-Control"));
        verifyNoInteractions(service);
    }

    @Test void ownerReceivesNoStoreAndOnlyOneValue() {
        var owner = mock(OidcUser.class);
        var auth = UsernamePasswordAuthenticationToken.authenticated(owner, "", List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        when(service.reveal(id, "password")).thenReturn(new AivenConnectionRevealResponse("password", "dummy"));
        var response = controller.reveal(id, new AivenConnectionRevealRequest("password"), auth, new MockHttpServletResponse());
        assertEquals("no-store", response.getHeaders().getCacheControl());
        assertEquals("dummy", response.getBody().value());
        verify(service).reveal(id, "password");
    }
}
