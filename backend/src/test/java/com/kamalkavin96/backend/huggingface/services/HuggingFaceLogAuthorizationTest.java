package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.config.HardeningProperties;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import com.kamalkavin96.backend.security.repository.ApiKeyRepository;
import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class HuggingFaceLogAuthorizationTest {
    private final SessionRepository<?> sessions = mock(SessionRepository.class);
    private final GoogleOwnerService google = mock(GoogleOwnerService.class);
    private final OwnerRepository owners = mock(OwnerRepository.class);
    private final ApiKeyRepository keys = mock(ApiKeyRepository.class);
    private final AuthProperties auth = mock(AuthProperties.class);
    private final HardeningProperties hardening = mock(HardeningProperties.class);
    private final HuggingFaceLogAuthorization guard = new HuggingFaceLogAuthorization(sessions, google, owners, keys, auth, hardening);

    @AfterEach void resetContext() { SecurityContextHolder.clearContext(); }

    @Test void rechecksApiKeyScopeAndRevocationById() {
        UUID id = UUID.randomUUID();
        var key = new ApiKeyPrincipal(id, "owner", Set.of(ApiKeyScope.HUGGINGFACE_MANAGE));
        var identity = UsernamePasswordAuthenticationToken.authenticated(key, null,
                List.of(new SimpleGrantedAuthority("ROLE_API_KEY")));
        SecurityContextHolder.getContext().setAuthentication(identity);
        when(auth.allows("owner@example.invalid", "owner")).thenReturn(true);
        when(keys.activeCredential(id)).thenReturn(Optional.of(new ApiKeyRepository.Credential(
                id, "owner", "owner@example.invalid", Set.of(ApiKeyScope.HUGGINGFACE_MANAGE))));
        var recheck = guard.capture(mock(HttpServletRequest.class));
        assertTrue(recheck.getAsBoolean());
        when(keys.activeCredential(id)).thenReturn(Optional.of(new ApiKeyRepository.Credential(
                id, "owner", "owner@example.invalid", Set.of(ApiKeyScope.INVENTORY_READ))));
        assertFalse(recheck.getAsBoolean());
        when(keys.activeCredential(id)).thenReturn(Optional.empty());
        assertFalse(recheck.getAsBoolean());
        verify(keys, times(3)).activeCredential(id);
    }

    @Test void rechecksPersistedSessionAndLogoutWithoutServletRequestRetention() {
        var user = mock(OidcUser.class);
        when(user.getSubject()).thenReturn("owner");
        var current = UsernamePasswordAuthenticationToken.authenticated(user, null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        SecurityContextHolder.getContext().setAuthentication(current);
        var request = mock(HttpServletRequest.class);
        var servletSession = mock(HttpSession.class);
        when(request.isUserInRole("ADMIN")).thenReturn(true);
        when(request.getSession(false)).thenReturn(servletSession);
        when(servletSession.getId()).thenReturn("session-id");
        var persisted = mock(Session.class);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(current);
        var created = Instant.now();
        when(persisted.getCreationTime()).thenReturn(created);
        when(persisted.getAttribute("SPRING_SECURITY_CONTEXT")).thenReturn(context);
        doReturn(persisted).when(sessions).findById("session-id");
        when(hardening.sessionAgeAllowed(created)).thenReturn(true);
        when(google.allowed(user)).thenReturn(true);
        when(owners.isBound("owner")).thenReturn(true);
        var recheck = guard.capture(request);
        SecurityContextHolder.clearContext();
        assertTrue(recheck.getAsBoolean());
        when(persisted.isExpired()).thenReturn(true);
        assertFalse(recheck.getAsBoolean());
        doReturn(null).when(sessions).findById("session-id");
        assertFalse(recheck.getAsBoolean());
    }

    @Test void rejectsMissingAuthenticationAndInventoryOnlyKey() {
        assertThrows(ResponseStatusException.class, () -> guard.capture(mock(HttpServletRequest.class)));
        var identity = new ApiKeyPrincipal(UUID.randomUUID(), "owner", Set.of(ApiKeyScope.INVENTORY_READ));
        SecurityContextHolder.getContext().setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                identity, null, List.of(new SimpleGrantedAuthority("ROLE_API_KEY"))));
        assertThrows(ResponseStatusException.class, () -> guard.capture(mock(HttpServletRequest.class)));
    }
}
