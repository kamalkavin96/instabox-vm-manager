package com.kamalkavin96.backend.security.repository;

import com.kamalkavin96.backend.security.dto.ApiKeyDtos.Summary;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class ApiKeyRepository {
    public record Credential(UUID id, String subject, String email, Set<ApiKeyScope> scopes) {}
    private final JdbcTemplate jdbc;
    public ApiKeyRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Transactional
    public void insert(UUID id, String subject, String name, String hash, String prefix, Instant now, Instant expires,
                       Set<ApiKeyScope> scopes) {
        jdbc.update("""
                INSERT INTO security.api_keys(id, owner_subject, name, key_hash, prefix, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, subject, name, hash, prefix, Timestamp.from(now), Timestamp.from(expires));
        for (ApiKeyScope scope : scopes) {
            jdbc.update("INSERT INTO security.api_key_scopes(api_key_id, scope) VALUES (?, ?)", id, scope.id());
        }
    }

    public List<Summary> list(String subject) {
        return jdbc.query("""
                SELECT k.id, k.name, k.prefix, k.created_at, k.expires_at, k.revoked_at, k.last_used_at,
                    COALESCE((SELECT string_agg(s.scope, ',' ORDER BY s.scope)
                    FROM security.api_key_scopes s WHERE s.api_key_id = k.id), '') AS scopes
                FROM security.api_keys k WHERE owner_subject = ? ORDER BY created_at DESC
                """, (rs, row) -> summary(rs), subject);
    }

    public Optional<Credential> authenticate(String hash) {
        return jdbc.query("""
                SELECT k.id, k.owner_subject, u.email,
                    COALESCE((SELECT string_agg(s.scope, ',' ORDER BY s.scope)
                    FROM security.api_key_scopes s WHERE s.api_key_id = k.id), '') AS scopes
                FROM security.api_keys k
                JOIN security.users u ON u.google_subject = k.owner_subject
                WHERE k.key_hash = ? AND k.revoked_at IS NULL AND k.expires_at > now()
                """, (rs, row) -> new Credential(rs.getObject("id", UUID.class),
                rs.getString("owner_subject"), rs.getString("email"),
                parseScopes(rs.getString("scopes"))), hash).stream().findFirst();
    }

    /** Revalidate an already authenticated long-lived stream without storing its plaintext key. */
    public Optional<Credential> activeCredential(UUID id) {
        return jdbc.query("""
                SELECT k.id, k.owner_subject, u.email,
                    COALESCE((SELECT string_agg(s.scope, ',' ORDER BY s.scope)
                    FROM security.api_key_scopes s WHERE s.api_key_id = k.id), '') AS scopes
                FROM security.api_keys k
                JOIN security.users u ON u.google_subject = k.owner_subject
                WHERE k.id = ? AND k.revoked_at IS NULL AND k.expires_at > now()
                """, (rs, row) -> new Credential(rs.getObject("id", UUID.class),
                rs.getString("owner_subject"), rs.getString("email"),
                parseScopes(rs.getString("scopes"))), id).stream().findFirst();
    }

    public void touch(UUID id) {
        jdbc.update("""
                UPDATE security.api_keys SET last_used_at = now()
                WHERE id = ? AND revoked_at IS NULL
                AND (last_used_at IS NULL OR last_used_at < now() - interval '1 minute')
                """, id);
    }

    public boolean revoke(String subject, UUID id) {
        return jdbc.update("""
                UPDATE security.api_keys SET revoked_at = COALESCE(revoked_at, now())
                WHERE id = ? AND owner_subject = ?
                """, id, subject) == 1;
    }

    private static Set<ApiKeyScope> parseScopes(String value) {
        if (value == null || value.isBlank()) return Set.of();
        var ids = Arrays.asList(value.split(","));
        var scopes = ids.stream().map(ApiKeyScope::fromId).flatMap(Optional::stream).collect(Collectors.toUnmodifiableSet());
        // Unknown database scope IDs fail closed, never elevate permissions.
        return scopes.size() == ids.size() ? scopes : Set.of();
    }

    private static Summary summary(ResultSet rs) throws SQLException {
        return new Summary(rs.getObject("id", UUID.class), rs.getString("name"),
                rs.getString("prefix"), instant(rs, "created_at"), instant(rs, "expires_at"),
                instant(rs, "revoked_at"), instant(rs, "last_used_at"),
                parseScopes(rs.getString("scopes")).stream().map(ApiKeyScope::id).sorted().toList());
    }
    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
