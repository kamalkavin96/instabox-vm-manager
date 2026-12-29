package com.kamalkavin96.backend.application.settings.audit.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class SecurityAuditSettingsService {
    private final JdbcTemplate jdbc;

    public SecurityAuditSettingsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Clear finished events for the authenticated owner, never other actors or the clear trail. */
    public int clearForOwner(String subject) {
        if (subject == null || subject.isBlank()) {
            throw new IllegalArgumentException("An authenticated owner is required");
        }
        return jdbc.update("""
                DELETE FROM security.audit_events
                WHERE actor_subject = ?
                  AND actor_type IN ('OWNER', 'API_KEY')
                  AND outcome <> 'STARTED'
                  AND event_type <> 'AUDIT_CLEAR'
                """, subject);
    }
}
