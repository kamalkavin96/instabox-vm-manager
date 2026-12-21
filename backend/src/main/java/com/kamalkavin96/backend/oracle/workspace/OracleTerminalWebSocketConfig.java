package com.kamalkavin96.backend.oracle.workspace;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.server.HandshakeInterceptor;
import java.util.Map;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class OracleTerminalWebSocketConfig implements WebSocketConfigurer {
    private final OracleTerminalHandler handler;
    private final OracleWorkspaceAccess access;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(handler, "/ws/oracle/terminal")
                .setAllowedOrigins(
                        "http://localhost:5173",
                        "http://127.0.0.1:5173")
                .addInterceptors(new HandshakeInterceptor() {
                    @Override
                    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                            WebSocketHandler handler, Map<String, Object> attributes) {
                        if (!(request instanceof ServletServerHttpRequest servlet))
                            return false;
                        var req = servlet.getServletRequest();
                        if (!access.allowed(req))
                            return false;
                        String tenancy = req.getParameter("tenancyId"), instance = req.getParameter("instanceId");
                        if (tenancy == null || instance == null || tenancy.length() > 255 || instance.length() > 255)
                            return false;
                        attributes.put("tenancy", tenancy);
                        attributes.put("instance", instance);
                        return true;
                    }

                    @Override
                    public void afterHandshake(ServerHttpRequest req, ServerHttpResponse res, WebSocketHandler handler,
                            Exception e) {
                    }
                }); // Spring's same-origin restriction remains enabled.
    }
}
