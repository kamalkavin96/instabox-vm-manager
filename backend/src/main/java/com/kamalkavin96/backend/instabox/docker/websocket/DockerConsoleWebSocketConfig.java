package com.kamalkavin96.backend.instabox.docker.websocket;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import java.util.Arrays;

/** Uses the existing application WebSocket transport. Never allow all origins. */
@Configuration
@EnableWebSocket
public class DockerConsoleWebSocketConfig implements WebSocketConfigurer {
    private final DockerConsoleWebSocketHandler handler;
    private final String[] origins;

    public DockerConsoleWebSocketConfig(DockerConsoleWebSocketHandler handler,
            @Value("${instabox.docker.console.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}") String origins) {
        this.handler = handler;
        this.origins = Arrays.stream(origins.split(",")).map(String::trim)
                .filter(s -> !s.isEmpty() && !s.contains("*")).toArray(String[]::new);
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(handler, "/ws/instabox/docker/*/*/*").setAllowedOrigins(origins);
    }
}
