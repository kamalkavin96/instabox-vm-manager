package com.kamalkavin96.backend.security.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Instant;
import java.util.Set;

/** Only the fixed Swagger entry page can be resumed after Google login. No user redirect URL is stored. */
final class SwaggerLoginNavigation {
    static final String INDEX = "/swagger-ui/index.html";
    static final String[] DOCS = {
            "/swagger-ui.html", "/swagger-ui", "/swagger-ui/**",
            "/v3/api-docs", "/v3/api-docs/**", "/v3/api-docs.yaml", "/webjars/swagger-ui/**"
    };
    private static final String RETURN_UNTIL = SwaggerLoginNavigation.class.getName() + ".returnUntil";
    private static final Set<String> ENTRY = Set.of("/swagger-ui.html", "/swagger-ui", "/swagger-ui/", INDEX);

    private SwaggerLoginNavigation() {}

    static boolean entry(HttpServletRequest request) {
        return "GET".equals(request.getMethod()) &&
                ENTRY.contains(request.getRequestURI().substring(request.getContextPath().length()));
    }

    static void start(HttpServletRequest request, HttpServletResponse response) {
        request.getSession(true).setAttribute(RETURN_UNTIL, Instant.now().plusSeconds(600).toEpochMilli());
        redirect(response, request.getContextPath() + "/oauth2/authorization/google");
    }

    static boolean resume(HttpServletRequest request, HttpServletResponse response) {
        var session = request.getSession(false);
        if (session == null) return false;
        var until = session.getAttribute(RETURN_UNTIL);
        session.removeAttribute(RETURN_UNTIL);
        if (!(until instanceof Long expires) || expires < Instant.now().toEpochMilli()) return false;
        redirect(response, request.getContextPath() + INDEX);
        return true;
    }

    private static void redirect(HttpServletResponse response, String fixedPath) {
        response.setHeader("Cache-Control", "no-store");
        response.setStatus(HttpServletResponse.SC_FOUND);
        response.setHeader("Location", fixedPath);
    }
}
