package com.kamalkavin96.backend.security.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class ApiKeyDtos {
    private ApiKeyDtos() {}
    public record Create(@NotBlank @Size(max = 100) String name,
                         @NotNull @Min(1) @Max(365) Integer expiresInDays) {}
    public record Summary(UUID id, String name, String prefix, Instant createdAt,
                          Instant expiresAt, Instant revokedAt, Instant lastUsedAt) {}
    public record Created(Summary key, String secret) {}
}
