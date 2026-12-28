package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.config.HardeningProperties;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import com.kamalkavin96.backend.security.repository.ApiKeyRepository;
import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.function.BooleanSupplier;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.session.SessionRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Recheck shared JDBC session/key authorization throughout an open SSE connection. */
@Component
public class HuggingFaceLogAuthorization {
    private final SessionRepository<?> sessions;
    private final GoogleOwnerService google;
    private final OwnerRepository owners;
    private final ApiKeyRepository keys;
    private final AuthProperties auth;
    private final HardeningProperties hardening;

    public HuggingFaceLogAuthorization(SessionRepository<?> sessions, GoogleOwnerService google,
            OwnerRepository owners, ApiKeyRepository keys, AuthProperties auth, HardeningProperties hardening) {
        this.sessions = sessions;
        this.google = google;
        this.owners = owners;
        this.keys = keys;
        this.auth = auth;
        this.hardening = hardening;
    }

    /** Capture only the identity of the authenticated caller, not their credential or servlet request. */
    public BooleanSupplier capture(HttpServletRequest request) {
        var current = SecurityContextHolder.getContext().getAuthentication();
        if (current == null || !current.isAuthenticated()) throw unauthorized();
        if (current.getPrincipal() instanceof ApiKeyPrincipal key) {
            if (!key.scopes().contains(ApiKeyScope.HUGGINGFACE_MANAGE)) throw unauthorized();
            var id = key.id();
            String subject = key.subject();
            return () -> keys.activeCredential(id)
                    .filter(record -> subject.equals(record.subject()) && auth.allows(record.email(), record.subject())
                            && record.scopes().contains(ApiKeyScope.HUGGINGFACE_MANAGE)).isPresent();
        }
        if (current.getPrincipal() instanceof OidcUser user && request.isUserInRole("ADMIN")) {
            var session = request.getSession(false);
            if (session == null) throw unauthorized();
            String id = session.getId();
            String subject = user.getSubject();
            return () -> {
                var persisted = sessions.findById(id);
                if (persisted == null || persisted.isExpired() || !hardening.sessionAgeAllowed(persisted.getCreationTime()))
                    return false;
                SecurityContext context = persisted.getAttribute("SPRING_SECURITY_CONTEXT");
                if (context == null || context.getAuthentication() == null || !context.getAuthentication().isAuthenticated())
                    return false;
                return context.getAuthentication().getPrincipal() instanceof OidcUser owner
                        && subject.equals(owner.getSubject()) && google.allowed(owner) && owners.isBound(subject)
                        && context.getAuthentication().getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            };
        }
        throw unauthorized();
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Log stream is not authorized");
    }
}
