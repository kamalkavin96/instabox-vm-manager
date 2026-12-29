package com.kamalkavin96.backend.security.config;

import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class HardeningProperties {
    public final boolean production;
    public final int globalPerMinute, peerPerMinute, oauthPerMinute, keyPerMinute, ownerPerMinute, auditDays, maxSockets;
    private final long maxSessionSeconds;
    private final String origin;

    public HardeningProperties(AuthProperties auth,
            @Value("${app.auth.production:false}") boolean production,
            @Value("${server.servlet.session.cookie.secure:true}") boolean secureCookie,
            @Value("${spring.security.oauth2.client.registration.google.redirect-uri}") String redirect,
            @Value("${server.forward-headers-strategy:none}") String forwarded,
            @Value("${app.auth.trust-proxy:false}") boolean trustProxy,
            @Value("${app.auth.rate.global:6000}") int global,
            @Value("${app.auth.rate.peer:600}") int peer,
            @Value("${app.auth.rate.oauth:20}") int oauth,
            @Value("${app.auth.rate.key:120}") int key,
            @Value("${app.auth.rate.owner:600}") int owner,
            @Value("${app.auth.audit-retention-days:90}") int days,
            @Value("${app.auth.absolute-session-seconds:28800}") long age,
            @Value("${app.auth.max-websockets:128}") int sockets) {
        this.origin = auth.origin();
        this.production = production || origin.startsWith("https://");
        if (!"none".equalsIgnoreCase(forwarded) && !trustProxy)
            throw new IllegalArgumentException("Forwarded headers require APP_TRUST_PROXY=true and an isolated trusted proxy");
        if (this.production && (!secureCookie || !origin.startsWith("https://")
                || !redirect.equals(origin + "/login/oauth2/code/google")))
            throw new IllegalArgumentException("Production requires HTTPS, secure cookies and a same-origin Google callback");
        globalPerMinute = bounded(global, 1, 100000);
        peerPerMinute = bounded(peer, 1, 100000);
        oauthPerMinute = bounded(oauth, 1, 1000);
        keyPerMinute = bounded(key, 1, 100000);
        ownerPerMinute = bounded(owner, 1, 100000);
        auditDays = bounded(days, 7, 365);
        if (age<60 || age>86400) throw new IllegalArgumentException("Invalid absolute session lifetime");
        maxSessionSeconds=age;
        maxSockets = bounded(sockets, 1, Integer.MAX_VALUE);
    }
    private static int bounded(int value, int min, int max) {
        if (value < min || value > max) throw new IllegalArgumentException("Security limit out of range");
        return value;
    }
    public boolean sessionAgeAllowed(Instant created) {
        return created != null && created.plusSeconds(maxSessionSeconds).isAfter(Instant.now());
    }
    public String csp() {
        return "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "
                + "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; "
                + "connect-src 'self' " + origin.replace("https://","wss://") + "; "
                + "worker-src 'self' blob:; img-src 'self' https: data: blob:; font-src 'self' data:; frame-src https:";
    }
}
