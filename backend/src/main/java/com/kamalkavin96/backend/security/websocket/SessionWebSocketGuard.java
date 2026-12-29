package com.kamalkavin96.backend.security.websocket;

import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.session.SessionRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.WebSocketHandlerDecorator;
import org.springframework.web.socket.server.HandshakeInterceptor;

@Component
public class SessionWebSocketGuard implements HandshakeInterceptor {
    private static final String SESSION = "im.auth.session";
    private static final CloseStatus UNAUTHORIZED = new CloseStatus(1008, "Authentication expired");
    private final SessionRepository<?> repository;
    private final GoogleOwnerService google;
    private final OwnerRepository owners;
    private final AuthProperties properties;
    private final com.kamalkavin96.backend.security.config.HardeningProperties hardening;
    private final java.util.concurrent.atomic.AtomicInteger open=new java.util.concurrent.atomic.AtomicInteger();
    private final Map<String, WebSocketSession> active = new ConcurrentHashMap<>();

    public SessionWebSocketGuard(SessionRepository<?> repository, GoogleOwnerService google,
                                 OwnerRepository owners, AuthProperties properties,com.kamalkavin96.backend.security.config.HardeningProperties hardening) {
        this.repository = repository; this.google = google; this.owners = owners; this.properties = properties;this.hardening=hardening;
    }

    public String origin() { return properties.origin(); }

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler handler,
                                   Map<String,Object> attributes) {
        if (!(request instanceof ServletServerHttpRequest servlet)) return false;
        var req = servlet.getServletRequest();
        if (!properties.origin().equals(req.getHeader("Origin")) || !req.isUserInRole("ADMIN")) return false;
        var session = req.getSession(false);
        if (session == null || !valid(session.getId())) return false;
        attributes.put(SESSION, session.getId());
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                               WebSocketHandler handler, Exception failure) {}

    public WebSocketHandler wrap(WebSocketHandler delegate) {
        return new WebSocketHandlerDecorator(delegate) {
            @Override public void afterConnectionEstablished(WebSocketSession session) throws Exception {
                Object id = session.getAttributes().get(SESSION);
                if (!(id instanceof String value) || !valid(value)) {
                    session.close(UNAUTHORIZED);
                    return;
                }
                if (open.incrementAndGet()>hardening.maxSockets) {
                    open.decrementAndGet();session.close(new CloseStatus(1013,"WebSocket limit reached (" + hardening.maxSockets + ")"));return;
                }
                active.put(session.getId(), session);
                try { super.afterConnectionEstablished(session); }
                catch (Exception e) { remove(session.getId()); throw e; }
            }
            @Override public void handleMessage(WebSocketSession session, WebSocketMessage<?> message) throws Exception {
                if (!active.containsKey(session.getId())) { session.close(UNAUTHORIZED); return; }
                super.handleMessage(session, message);
            }
            @Override public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
                remove(session.getId());
                super.afterConnectionClosed(session, status);
            }
        };
    }

    // Re-check shared JDBC sessions (including logout on another backend replica).
    // One lookup per HTTP session, not per terminal keystroke.
    @Scheduled(fixedDelay = 5000)
    public void closeExpired() {
        var checked = new java.util.HashMap<String, Boolean>();
        active.values().forEach(socket -> {
            String id = (String) socket.getAttributes().get(SESSION);
            if (id == null || !checked.computeIfAbsent(id, this::valid)) close(socket);
        });
    }

    public void closeForSession(String id) {
        active.values().forEach(socket -> {
            if (id.equals(socket.getAttributes().get(SESSION))) close(socket);
        });
    }

    private boolean valid(String id) {
        try {
            var session = repository.findById(id);
            if (session == null || session.isExpired() || !hardening.sessionAgeAllowed(session.getCreationTime())) return false;
            SecurityContext context = session.getAttribute("SPRING_SECURITY_CONTEXT");
            return context != null && context.getAuthentication() != null
                    && context.getAuthentication().getPrincipal() instanceof OidcUser user
                    && google.allowed(user) && owners.isBound(user.getSubject());
        } catch (RuntimeException e) { return false; } // fail closed if storage is unavailable
    }

    private void remove(String id) { if (active.remove(id)!=null) open.decrementAndGet(); }

    private void close(WebSocketSession socket) {
        remove(socket.getId());
        try { if (socket.isOpen()) socket.close(UNAUTHORIZED); }
        catch (Exception ignored) { /* transport may already be closed */ }
    }
}
