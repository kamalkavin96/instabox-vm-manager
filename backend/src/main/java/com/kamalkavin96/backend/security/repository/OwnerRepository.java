package com.kamalkavin96.backend.security.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class OwnerRepository {
    private final JdbcTemplate jdbc;
    public OwnerRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Transactional
    public boolean bind(String subject, String email, String name) {
        // The single-row constraint and ON CONFLICT make concurrent first logins safe.
        jdbc.update("""
                INSERT INTO security.users(singleton, google_subject, email, display_name)
                VALUES (TRUE, ?, ?, ?) ON CONFLICT (singleton) DO NOTHING
                """, subject, email, name);
        return jdbc.update("""
                UPDATE security.users SET email = ?, display_name = ?, last_login_at = now()
                WHERE singleton = TRUE AND google_subject = ?
                """, email, name, subject) == 1;
    }

    public boolean isBound(String subject) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM security.users WHERE singleton = TRUE AND google_subject = ?)
                """, Boolean.class, subject));
    }
}
