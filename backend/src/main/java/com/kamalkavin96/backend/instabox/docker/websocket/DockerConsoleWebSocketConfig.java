package com.kamalkavin96.backend.instabox.docker.websocket;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;

/** Uses the existing application WebSocket transport. Never allow all origins. */
@Configuration
@EnableWebSocket
public class DockerConsoleWebSocketConfig implements WebSocketConfigurer {
    private final DockerConsoleWebSocketHandler handler;
    private final SessionWebSocketGuard guard;

    public DockerConsoleWebSocketConfig(DockerConsoleWebSocketHandler handler, SessionWebSocketGuard guard) {
        this.handler = handler;
        this.guard = guard;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(guard.wrap(handler), "/ws/instabox/docker/*/*/*")
                .setAllowedOrigins(guard.origin()).addInterceptors(guard);
    }
}
