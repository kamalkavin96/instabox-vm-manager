package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.service.AuditService;
import com.kamalkavin96.backend.security.service.RateLimitService;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.web.filter.OncePerRequestFilter;

final class PeerRateLimitFilter extends OncePerRequestFilter {
    private final RateLimitService limits;
    PeerRateLimitFilter(RateLimitService limits) { this.limits=limits; }
    static boolean shell(HttpServletRequest req) {
        if (!"GET".equals(req.getMethod()) && !"HEAD".equals(req.getMethod())) return false;
        String path=req.getRequestURI().substring(req.getContextPath().length());
        return path.equals("/") || path.equals("/index.html") || path.equals("/app") || path.startsWith("/app/")
                || path.startsWith("/assets/") || path.equals("/favicon.svg") || path.equals("/icons.svg");
    }
    static void reject(HttpServletResponse res) throws IOException {
        res.setHeader("Retry-After",Long.toString(RateLimitService.retryAfter()));
        SecurityConfig.error(res,429,"Rate limit exceeded");
    }
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws ServletException,IOException {
        String path=req.getRequestURI();
        boolean oauth=path.startsWith(req.getContextPath()+"/oauth2/") || path.startsWith(req.getContextPath()+"/login/oauth2/");
        if (!shell(req) && !limits.allowPeer(AuditService.peer(req),oauth)) { reject(res); return; }
        chain.doFilter(req,res);
    }
}
