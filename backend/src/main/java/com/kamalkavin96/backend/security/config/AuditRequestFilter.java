package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import com.kamalkavin96.backend.security.service.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.UUID;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.filter.OncePerRequestFilter;

/** Credential quota and durable, redacted HTTP request-level audit before execution. */
final class AuditRequestFilter extends OncePerRequestFilter {
    private final RateLimitService limits;
    private final AuditService audit;
    private final ApiKeyService keys;
    AuditRequestFilter(RateLimitService limits,AuditService audit,ApiKeyService keys) {
        this.limits=limits;this.audit=audit;this.keys=keys;
    }
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws ServletException,IOException {
        if (PeerRateLimitFilter.shell(req)) { chain.doFilter(req,res);return; }
        var auth=SecurityContextHolder.getContext().getAuthentication();
        Object principal=auth==null?null:auth.getPrincipal();
        ApiKeyPrincipal key=principal instanceof ApiKeyPrincipal k?k:null;
        String subject=key!=null?key.subject():principal instanceof OidcUser user?user.getSubject():null;
        String path=req.getRequestURI().substring(req.getContextPath().length());
        boolean callback=path.equals("/login/oauth2/code/google"), login=path.equals("/oauth2/authorization/google");
        boolean webhook=path.startsWith("/api/v1/render/webhook-receiver/");
        boolean session=path.equals("/api/v1/auth/session");
        UUID id=null;
        try {
            if (subject!=null && !limits.allowIdentity(key==null?"owner:"+subject:"key:"+key.id(),key!=null)) {
                PeerRateLimitFilter.reject(res);return;
            }
            if (key!=null) keys.touch(key.id());
            if (!session && !path.equals("/api/v1/auth/audit") && (subject!=null || callback || login || webhook)) {
                String type=key!=null?"API_KEY":subject!=null?"OWNER":webhook?"WEBHOOK":"ANONYMOUS";
                String event=callback?"OAUTH_CALLBACK":login?"LOGIN_START":webhook?"WEBHOOK":path.equals("/api/v1/auth/logout")?"LOGOUT":
                        path.equals("/api/v1/auth/api-keys") && "POST".equals(req.getMethod())?"KEY_CREATE":
                        path.startsWith("/api/v1/auth/api-keys/") && "DELETE".equals(req.getMethod())?"KEY_REVOKE":"HTTP_REQUEST";
                String route=callback||login||session?path:webhook?"/api/v1/render/webhook-receiver/{owner}":AuditService.safeRoute(req);
                id=audit.start(req,type,subject,key==null?null:key.id(),event,route);
            }
        } catch (RuntimeException unavailable) {
            SecurityConfig.error(res,503,"Security storage unavailable");return;
        }
        long start=System.nanoTime();
        boolean failed=true;
        try { chain.doFilter(req,res);failed=false; }
        finally {
            if (id!=null) {
                int status=failed?500:res.getStatus();
                String outcome=failed||status>=500?"ERROR":status>=400?"DENIED":
                        "LOGIN_FAILURE".equals(req.getAttribute(AuditService.EVENT))?"DENIED":req.isAsyncStarted()?"ACCEPTED_ASYNC":"COMPLETED";
                audit.finish(id,req,status,outcome,(System.nanoTime()-start)/1000000);
            } else if (subject==null && !session && (res.getStatus()==401 || res.getStatus()==403)) {
                audit.rejected(req,"UNAUTHENTICATED_DENIAL",res.getStatus());
            }
        }
    }
}
