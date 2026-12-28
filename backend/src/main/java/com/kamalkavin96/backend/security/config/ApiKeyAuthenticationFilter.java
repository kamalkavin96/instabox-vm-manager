package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.service.ApiKeyService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Collections;
import java.util.ArrayList;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.service.AuditService;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

final class ApiKeyAuthenticationFilter extends OncePerRequestFilter {
    static final String HEADER = "X-API-Key";
    private final ApiKeyService keys;
    private final ApiKeyScopePolicy policy;
    private final AuditService audit;
    ApiKeyAuthenticationFilter(ApiKeyService keys,ApiKeyScopePolicy policy,AuditService audit) {
        this.keys=keys;this.policy=policy;this.audit=audit;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        var supplied = Collections.list(req.getHeaders(HEADER));
        java.util.Optional<ApiKeyPrincipal> subject;
        try {
            subject=supplied.size()==1?keys.authenticate(supplied.getFirst()):java.util.Optional.empty();
        } catch (RuntimeException unavailable) {
            SecurityConfig.error(res,503,"Security storage unavailable");return;
        }
        if (subject.isEmpty()) {
            audit.rejected(req,"INVALID_KEY",401);
            SecurityConfig.error(res, 401, "Invalid or expired API key");
            return;
        }
        var context = SecurityContextHolder.createEmptyContext();
        var authorities=new ArrayList<SimpleGrantedAuthority>();
        authorities.add(new SimpleGrantedAuthority("ROLE_API_KEY"));
        if (policy.oracleWorkspace(req,subject.get().scopes())) authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(subject.get(),null,authorities));
        SecurityContextHolder.setContext(context);
        try { chain.doFilter(req, res); }
        finally { SecurityContextHolder.clearContext(); }
    }
}
