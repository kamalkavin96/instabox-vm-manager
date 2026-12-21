package com.kamalkavin96.backend.oracle.workspace;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@Component
public class OracleWorkspaceAccess {

    @Value("${oracle.workspace.enabled:false}")
    private boolean enabled;

    @Value("${oracle.workspace.local-only:false}")
    private boolean localOnly;

    @Value("${oracle.workspace.admin-role:ADMIN}")
    private String role;

    public boolean allowed(HttpServletRequest request) {

        if (!enabled) {
            return false;
        }

        // Local development without Spring Security
        if (localOnly) {
            return isLoopback(request.getRemoteAddr());
        }

        // Future Spring Security integration
        return request.getUserPrincipal() != null
                && request.isUserInRole(role);
    }

    public void require(HttpServletRequest request) {

        if (!allowed(request)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Oracle workspace access denied"
            );
        }

        String method = request.getMethod();

        if (!"GET".equals(method)
                && !"HEAD".equals(method)
                && !"oracle-workspace".equals(
                        request.getHeader("X-Oracle-Workspace"))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Missing workspace request header"
            );
        }
    }

    private boolean isLoopback(String address) {

        try {
            return address != null
                    && InetAddress.getByName(address)
                    .isLoopbackAddress();

        } catch (UnknownHostException exception) {
            return false;
        }
    }
}