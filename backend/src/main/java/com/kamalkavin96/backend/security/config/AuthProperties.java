package com.kamalkavin96.backend.security.config;

import java.net.URI;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AuthProperties {
    private final String email;
    private final String subject;
    private final String origin;

    public AuthProperties(@Value("${app.auth.allowed-email}") String email,
                          @Value("${app.auth.allowed-google-sub:}") String subject,
                          @Value("${app.auth.public-origin}") String origin) {
        this.email = email.trim().toLowerCase(Locale.ROOT);
        this.subject = subject.trim();
        URI uri = URI.create(origin.trim());
        String host = uri.getHost();
        boolean local = "localhost".equals(host) || "127.0.0.1".equals(host) || "[::1]".equals(host);
        if (host == null || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null
                || (uri.getPath() != null && !uri.getPath().isEmpty() && !"/".equals(uri.getPath()))
                || !("https".equals(uri.getScheme()) || (local && "http".equals(uri.getScheme())))) {
            throw new IllegalArgumentException("APP_PUBLIC_ORIGIN must be an HTTPS origin (HTTP only on loopback)");
        }
        if (!this.email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || this.email.length() > 320
                || this.subject.length() > 255) {
            throw new IllegalArgumentException("Set APP_ALLOWED_EMAIL to the one authorized Google account");
        }
        this.origin = uri.getScheme() + "://" + uri.getRawAuthority();
    }

    public String email() { return email; }
    public String origin() { return origin; }
    public String appUrl() { return origin + "/app/"; }

    public boolean allows(String email, String subject) {
        return email != null && this.email.equals(email.trim().toLowerCase(Locale.ROOT))
                && subject != null && !subject.isBlank() && subject.length() <= 255
                && (this.subject.isEmpty() || this.subject.equals(subject));
    }
}
