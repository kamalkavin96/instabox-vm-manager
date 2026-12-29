package com.kamalkavin96.backend.instabox.ports.cleanup;

import java.net.InetAddress;
import java.net.URI;
import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/** Conservative cleanup eligibility; no network or database writes. */
public final class PortCleanupPolicy {
    private PortCleanupPolicy() {}
    public static final Set<Integer> RESERVED = Set.of(5901, 6768);

    public record Identity(String machineId, String portId, Integer portNumber,
                           String portName, String url, String protocol, String access, Instant createdAt) {}

    private static String normalized(String value) {
        return value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
    }
    public static boolean ready(String state, String desired, Boolean runtimeReady) {
        boolean running = Set.of("running", "ready", "active").contains(normalized(state));
        String intent = normalized(desired);
        return running && !Boolean.FALSE.equals(runtimeReady)
                && (intent.isEmpty() || Set.of("running", "ready", "active").contains(intent));
    }
    public static URI validatedUrl(Identity port, Set<String> suffixes) {
        if (port == null || port.machineId() == null || port.machineId().isBlank()
                || port.portId() == null || port.portId().isBlank()
                || port.createdAt() == null || port.portNumber() == null
                || port.portNumber() < 1024 || port.portNumber() > 65535
                || RESERVED.contains(port.portNumber()) || !"public".equals(normalized(port.access()))) return null;
        if (!Set.of("http", "https", "tcp", "").contains(normalized(port.protocol()))) return null;
        try {
            URI uri = URI.create(port.url());
            String host = uri.getHost();
            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null || uri.getRawUserInfo() != null
                    || (uri.getPort() != -1 && uri.getPort() != 443)
                    || uri.getRawQuery() != null || uri.getRawFragment() != null
                    || !(uri.getRawPath() == null || uri.getRawPath().isEmpty() || uri.getRawPath().equals("/"))) return null;
            String h = host.toLowerCase(Locale.ROOT);
            if (h.endsWith(".") || !h.matches("[a-z0-9.-]+")) return null;
            // Only subdomains of an explicitly configured provider-owned suffix.
            if (suffixes.stream().noneMatch(s -> s != null && h.endsWith("." + s) && h.length() > s.length()+1)) return null;
            return uri;
        } catch (RuntimeException e) { return null; }
    }

    public static boolean publicAddress(InetAddress address) {
        if (address == null || address.isAnyLocalAddress() || address.isLoopbackAddress()
                || address.isLinkLocalAddress() || address.isSiteLocalAddress() || address.isMulticastAddress()) return false;
        byte[] b = address.getAddress();
        if (b.length == 4) {
            int a = b[0] & 255, c = b[1] & 255, d = b[2] & 255;
            return a > 0 && a < 224 && a != 10 && a != 127
                    && !(a == 100 && c >= 64 && c <= 127)
                    && !(a == 169 && c == 254) && !(a == 172 && c >= 16 && c <= 31)
                    && !(a == 192 && (c == 168 || c == 0 || (c == 88 && d == 99)))
                    && !(a == 198 && (c == 18 || c == 19 || (c == 51 && d == 100)))
                    && !(a == 203 && c == 0 && d == 113);
        }
        // IPv6 global unicast only; excludes ULA, mapped IPv4 and link-local.
        return b.length == 16 && (b[0] & 0xe0) == 0x20
                && !(b[0] == 0x20 && b[1] == 0x01 && b[2] == 0x0d && (b[3]&255) == 0xb8);
    }

    public static boolean matchesEmpty(int status, String body, int port) {
        if (status != 502 || body == null || body.length() > 32768) return false;
        String text = body.replaceAll("(?is)<(script|style)\\b[^>]*>.*?</\\1\\s*>", " ")
                .replaceAll("(?s)<[^>]*>", " ").replace("&nbsp;", " ").replace("&#160;", " ")
                .replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
        if (!Pattern.compile("nothing is listening on this port in the sandbox\\s*\\.").matcher(text).find()) return false;
        return Pattern.compile("start an http server on port\\s+" + port + "\\s*\\.").matcher(text).find();
    }

    /** Length-framed fields avoid ambiguity; never send this material to the browser. */
    public static String fingerprint(Identity id) {
        StringBuilder b = new StringBuilder();
        for (Object field : new Object[]{id.machineId(), id.portId(), id.portNumber(), id.portName(),
                id.url(), id.protocol(), id.access(), id.createdAt()}) {
            String v = field == null ? null : field.toString();
            b.append(v == null ? "-1:" : v.length() + ":" + v);
        }
        return b.toString();
    }
}
