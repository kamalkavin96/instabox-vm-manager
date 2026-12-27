package com.kamalkavin96.backend.config;

import com.kamalkavin96.backend.websocket.TerminalWebSocketHandler;
import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private final TerminalWebSocketHandler terminalWebSocketHandler;

    private final SessionWebSocketGuard guard;

    public WebSocketConfig(TerminalWebSocketHandler terminalWebSocketHandler, SessionWebSocketGuard guard) {
        this.terminalWebSocketHandler = terminalWebSocketHandler;
        this.guard = guard;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(guard.wrap(terminalWebSocketHandler), "/ws/machines/*/terminal")
                .setAllowedOrigins(guard.origin()).addInterceptors(guard);
    }
}
