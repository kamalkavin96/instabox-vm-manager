package com.kamalkavin96.backend.instabox.ports.cleanup;

import org.springframework.stereotype.Component;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;

/** Short-lived scan receipt tied to exact IDs and URL metadata, not a deletion authority. */
@Component
public class PortCleanupReview {
    static final long TTL_SECONDS = 900;
    private final byte[] secret = new byte[32];
    public PortCleanupReview() { new SecureRandom().nextBytes(secret); }

    public String issue(PortCleanupPolicy.Identity identity) {
        long expires = Instant.now().getEpochSecond() + TTL_SECONDS;
        return expires + "." + sign(identity, expires);
    }
    public boolean valid(PortCleanupPolicy.Identity identity, String token) {
        if (identity == null || token == null || !token.matches("[0-9]{1,12}\\.[0-9a-f]{64}")) return false;
        try {
            int dot = token.indexOf('.');
            long expiry = Long.parseLong(token.substring(0, dot)), now = Instant.now().getEpochSecond();
            if (expiry <= now || expiry > now + TTL_SECONDS) return false;
            return MessageDigest.isEqual(token.substring(dot+1).getBytes(StandardCharsets.US_ASCII),
                    sign(identity, expiry).getBytes(StandardCharsets.US_ASCII));
        } catch (RuntimeException e) { return false; }
    }
    private String sign(PortCleanupPolicy.Identity identity, long expiry) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((expiry + ":" + PortCleanupPolicy.fingerprint(identity))
                    .getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException("Unable to sign cleanup receipt", e); }
    }
}
