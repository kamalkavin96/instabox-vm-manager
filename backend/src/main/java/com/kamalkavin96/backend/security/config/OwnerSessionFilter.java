package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import com.kamalkavin96.backend.security.repository.OwnerRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.filter.OncePerRequestFilter;

final class OwnerSessionFilter extends OncePerRequestFilter {
    private final GoogleOwnerService service;
    private final OwnerRepository owners;
    private final HardeningProperties hardening;
    private final boolean swaggerEnabled;
    private final com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard sockets;
    OwnerSessionFilter(GoogleOwnerService service, OwnerRepository owners, HardeningProperties hardening,
            com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard sockets, boolean swaggerEnabled) {
        this.service=service;this.owners=owners;this.hardening=hardening;this.sockets=sockets;this.swaggerEnabled=swaggerEnabled;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        if (PeerRateLimitFilter.shell(req)) { chain.doFilter(req,res); return; }
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof OidcUser user) {
            var current=req.getSession(false);
            boolean allowed;
            try {
                allowed=current!=null && hardening.sessionAgeAllowed(java.time.Instant.ofEpochMilli(current.getCreationTime()))
                        && service.allowed(user) && owners.isBound(user.getSubject());
            } catch (RuntimeException unavailable) {
                SecurityConfig.error(res,503,"Security storage unavailable");return;
            }
            if (!allowed) {
                SecurityContextHolder.clearContext();
                var session=req.getSession(false);
                if (session!=null) { sockets.closeForSession(session.getId()); session.invalidate(); }
                if (swaggerEnabled && SwaggerLoginNavigation.entry(req)) SwaggerLoginNavigation.start(req,res);
                else SecurityConfig.error(res,401,"Session no longer authorized");
                return;
            }
        }
        chain.doFilter(req, res);
    }
}
