package com.kamalkavin96.backend.security.repository;

import com.kamalkavin96.backend.security.dto.ApiKeyDtos.Summary;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ApiKeyRepository {
    public record Credential(UUID id, String subject, String email) {}
    private final JdbcTemplate jdbc;
    public ApiKeyRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public void insert(UUID id, String subject, String name, String hash, String prefix, Instant now, Instant expires) {
        jdbc.update("""
                INSERT INTO security.api_keys(id, owner_subject, name, key_hash, prefix, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, subject, name, hash, prefix, Timestamp.from(now), Timestamp.from(expires));
    }

    public List<Summary> list(String subject) {
        return jdbc.query("""
                SELECT id, name, prefix, created_at, expires_at, revoked_at, last_used_at
                FROM security.api_keys WHERE owner_subject = ? ORDER BY created_at DESC
                """, (rs, row) -> summary(rs), subject);
    }

    public Optional<Credential> authenticate(String hash) {
        return jdbc.query("""
                SELECT k.id, k.owner_subject, u.email FROM security.api_keys k
                JOIN security.users u ON u.google_subject = k.owner_subject
                WHERE k.key_hash = ? AND k.revoked_at IS NULL AND k.expires_at > now()
                """, (rs, row) -> new Credential(rs.getObject("id", UUID.class),
                rs.getString("owner_subject"), rs.getString("email")), hash).stream().findFirst();
    }

    public void touch(UUID id) {
        // At most one database write per key per minute, even across replicas.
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

    private static Summary summary(ResultSet rs) throws SQLException {
        return new Summary(rs.getObject("id", UUID.class), rs.getString("name"),
                rs.getString("prefix"), instant(rs, "created_at"), instant(rs, "expires_at"),
                instant(rs, "revoked_at"), instant(rs, "last_used_at"));
    }
    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
