package com.kamalkavin96.backend.oracle.workspace;

import lombok.RequiredArgsConstructor;
import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;
import com.kamalkavin96.backend.oracle.docker.OracleDockerConsoleWebSocketHandler;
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
    private final OracleDockerConsoleWebSocketHandler docker;
    private final OracleWorkspaceAccess access;
    private final SessionWebSocketGuard guard;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(guard.wrap(handler), "/ws/oracle/terminal")
                .setAllowedOrigins(guard.origin()).addInterceptors(guard)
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
        registry.addHandler(guard.wrap(docker), "/ws/oracle/docker")
                .setAllowedOrigins(guard.origin()).addInterceptors(guard)
                .addInterceptors(new HandshakeInterceptor() {
                    @Override public boolean beforeHandshake(ServerHttpRequest request,ServerHttpResponse response,
                            WebSocketHandler handler,Map<String,Object> attributes) {
                        if(!(request instanceof ServletServerHttpRequest servlet)||!access.allowed(servlet.getServletRequest()))return false;
                        var req=servlet.getServletRequest();
                        for(String key:new String[]{"tenancyId","instanceId","container","mode"}) {
                            String value=req.getParameter(key);
                            if(value==null||value.isBlank()||value.length()>255)return false;
                            attributes.put(switch(key){case "tenancyId"->"tenancy";case "instanceId"->"instance";default->key;},value);
                        }
                        String container=req.getParameter("container"),mode=req.getParameter("mode");
                        if(!container.matches("[a-f0-9]{64}")||!java.util.Set.of("logs","auto","bash","sh").contains(mode))return false;
                        String tail=req.getParameter("tail"),timestamps=req.getParameter("timestamps");
                        if(tail!=null&&!java.util.Set.of("0","100","200","500","1000").contains(tail))return false;
                        if(timestamps!=null&&!java.util.Set.of("true","false").contains(timestamps))return false;
                        attributes.put("tail",tail==null?"200":tail);attributes.put("timestamps",timestamps==null?"true":timestamps);
                        return true;
                    }
                    @Override public void afterHandshake(ServerHttpRequest req,ServerHttpResponse res,WebSocketHandler handler,Exception e){}
                });
    }
}
