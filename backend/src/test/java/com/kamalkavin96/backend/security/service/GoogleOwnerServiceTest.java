package com.kamalkavin96.backend.security.service;

import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.repository.OwnerRepository;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GoogleOwnerServiceTest {
    private final OwnerRepository owners = mock(OwnerRepository.class);
    private final GoogleOwnerService service = new GoogleOwnerService(
            new AuthProperties("owner@example.com", "", "https://manager.example.com"), owners);

    private OidcUserRequest request(String email, boolean verified, String subject) {
        var token = new OidcIdToken("test-id-token", Instant.now(), Instant.now().plusSeconds(300),
                java.util.Map.of("sub", subject, "email", email, "email_verified", verified, "name", "Owner"));
        var registration = mock(ClientRegistration.class);
        when(registration.getRegistrationId()).thenReturn("google");
        var request = mock(OidcUserRequest.class);
        when(request.getClientRegistration()).thenReturn(registration);
        when(request.getIdToken()).thenReturn(token);
        return request;
    }

    @Test void permitsVerifiedConfiguredAccountOnly() {
        when(owners.bind("sub-1", "owner@example.com", "Owner")).thenReturn(true);
        var user = service.loadUser(request("owner@example.com", true, "sub-1"));
        assertEquals("sub-1", user.getName());
        assertTrue(user.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")));
        assertThrows(OAuth2AuthenticationException.class, () -> service.loadUser(request("other@example.com", true, "sub-2")));
        assertThrows(OAuth2AuthenticationException.class, () -> service.loadUser(request("owner@example.com", false, "sub-1")));
        verify(owners, times(1)).bind(anyString(), anyString(), anyString());
    }

    @Test void preventsSecondSubjectEvenWithMatchingEmail() {
        when(owners.bind("sub-2", "owner@example.com", "Owner")).thenReturn(false);
        assertThrows(OAuth2AuthenticationException.class, () -> service.loadUser(request("owner@example.com", true, "sub-2")));
    }
}
