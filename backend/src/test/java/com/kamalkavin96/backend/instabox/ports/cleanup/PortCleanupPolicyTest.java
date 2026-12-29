package com.kamalkavin96.backend.instabox.ports.cleanup;

import org.junit.jupiter.api.Test;
import java.net.InetAddress;
import java.time.Instant;
import java.util.Set;
import static org.junit.jupiter.api.Assertions.*;

class PortCleanupPolicyTest {
    static final String MESSAGE = "Nothing is listening on this port in the sandbox. Start an HTTP server on port 8090.";
    static PortCleanupPolicy.Identity port(String url, String access, int number) {
        return new PortCleanupPolicy.Identity("machine-a", "port-a", number, "test", url, "http", access, Instant.parse("2026-01-01T00:00:00Z"));
    }

    @Test void onlySpecific502AndExactPortAreEligible() {
        assertTrue(PortCleanupPolicy.matchesEmpty(502, MESSAGE, 8090));
        assertTrue(PortCleanupPolicy.matchesEmpty(502, "<h2>Nothing is listening on this port in the sandbox.</h2><p>Start an HTTP server on port <b>8090</b>.</p>", 8090));
        assertFalse(PortCleanupPolicy.matchesEmpty(200, MESSAGE, 8090));
        assertFalse(PortCleanupPolicy.matchesEmpty(502, "Bad Gateway", 8090));
        assertFalse(PortCleanupPolicy.matchesEmpty(502, MESSAGE, 809));
        assertFalse(PortCleanupPolicy.matchesEmpty(502, MESSAGE.replace("sandbox.", "sandbox"), 8090));
        assertFalse(PortCleanupPolicy.matchesEmpty(502, "<script>"+MESSAGE+"</script>", 8090));
        assertFalse(PortCleanupPolicy.matchesEmpty(502, "x".repeat(33000)+MESSAGE, 8090));
    }

    @Test void acceptsOnlyPublicProviderHttpsRoot() {
        var suffixes = Set.of("instabox.tech");
        assertNotNull(PortCleanupPolicy.validatedUrl(port("https://p1.instabox.tech/", "public", 8090), suffixes));
        for (String url : new String[]{"http://p1.instabox.tech/", "https://p1.instabox.tech.evil.test/",
                "https://instabox.tech/", "https://p1.instabox.tech:8443/", "https://127.0.0.1/",
                "https://p1.instabox.tech@evil.test/", "https://p1.instabox.tech/?secret=1", "https://p1.instabox.tech/private"})
            assertNull(PortCleanupPolicy.validatedUrl(port(url, "public", 8090), suffixes), url);
        assertNull(PortCleanupPolicy.validatedUrl(port("https://p1.instabox.tech/", "private", 8090), suffixes));
        assertNull(PortCleanupPolicy.validatedUrl(port("https://p1.instabox.tech/", "public", 5901), suffixes));
        assertNull(PortCleanupPolicy.validatedUrl(port("https://p1.instabox.tech/", "public", 22), suffixes));
    }

    @Test void skipsNonRunningAndTransitioningMachines() {
        assertTrue(PortCleanupPolicy.ready("running", "running", true));
        assertTrue(PortCleanupPolicy.ready("ready", "active", true));
        assertFalse(PortCleanupPolicy.ready("stopped", "stopped", true));
        assertFalse(PortCleanupPolicy.ready("running", "stopped", true));
        assertFalse(PortCleanupPolicy.ready("running", "running", false));
        assertFalse(PortCleanupPolicy.ready(null, null, null));
    }

    @Test void rejectsPrivateNetworkAddresses() throws Exception {
        for (String ip : new String[]{"127.0.0.1","10.0.0.1","169.254.169.254","100.64.0.1","192.168.10.1","172.16.1.2","::1","fc00::1","fe80::1"})
            assertFalse(PortCleanupPolicy.publicAddress(InetAddress.getByName(ip)), ip);
        assertTrue(PortCleanupPolicy.publicAddress(InetAddress.getByName("8.8.8.8")));
    }
}
