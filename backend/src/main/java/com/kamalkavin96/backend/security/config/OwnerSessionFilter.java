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
    OwnerSessionFilter(GoogleOwnerService service, OwnerRepository owners) {
        this.service = service; this.owners = owners;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof OidcUser user
                && (!service.allowed(user) || !owners.isBound(user.getSubject()))) {
            SecurityContextHolder.clearContext();
            var session = req.getSession(false);
            if (session != null) session.invalidate();
            SecurityConfig.error(res, 401, "Session no longer authorized");
            return;
        }
        chain.doFilter(req, res);
    }
}
