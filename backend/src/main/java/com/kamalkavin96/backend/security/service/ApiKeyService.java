package com.kamalkavin96.backend.security.service;

import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.dto.ApiKeyDtos;
import com.kamalkavin96.backend.security.repository.ApiKeyRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApiKeyService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Pattern FORMAT = Pattern.compile("im_live_[A-Za-z0-9_-]{43}");
    private final ApiKeyRepository keys;
    private final AuthProperties properties;

    public ApiKeyService(ApiKeyRepository keys, AuthProperties properties) {
        this.keys = keys;
        this.properties = properties;
    }

    public ApiKeyDtos.Created create(String subject, ApiKeyDtos.Create request) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String secret = "im_live_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String prefix = secret.substring(0, 16);
        UUID id = UUID.randomUUID();
        Instant now = Instant.now();
        Instant expires = now.plus(request.expiresInDays(), ChronoUnit.DAYS);
        String name = request.name().trim();
        keys.insert(id, subject, name, hash(secret), prefix, now, expires);
        return new ApiKeyDtos.Created(new ApiKeyDtos.Summary(id, name, prefix, now, expires, null, null), secret);
    }

    public List<ApiKeyDtos.Summary> list(String subject) { return keys.list(subject); }

    public void revoke(String subject, UUID id) {
        if (!keys.revoke(subject, id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "API key not found");
    }

    public Optional<String> authenticate(String secret) {
        if (secret == null || !FORMAT.matcher(secret).matches()) return Optional.empty();
        return keys.authenticate(hash(secret))
                .filter(key -> properties.allows(key.email(), key.subject()))
                .map(key -> { keys.touch(key.id()); return key.subject(); });
    }

    static String hash(String secret) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(secret.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException("SHA-256 unavailable", e); }
    }
}
