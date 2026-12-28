package com.kamalkavin96.backend.security.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class ApiKeyDtos {
    private ApiKeyDtos() {}
    public record Create(@NotBlank @Size(max = 100) String name,
                         @NotNull @Min(1) @Max(90) Integer expiresInDays,
                         @NotEmpty @Size(max = 17) Set<@NotBlank @Size(max = 50) String> scopes) {}
    public record Summary(UUID id, String name, String prefix, Instant createdAt,
                          Instant expiresAt, Instant revokedAt, Instant lastUsedAt, List<String> scopes) {}
    public record Created(Summary key, String secret) {}
    public record ScopeOption(String id, String label, boolean privileged, String description) {}
}
