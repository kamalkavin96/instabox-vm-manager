package com.kamalkavin96.backend.application.settings.audit.service;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class SecurityAuditSettingsServiceTest {
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final SecurityAuditSettingsService service = new SecurityAuditSettingsService(jdbc);

    @Test void deletesOnlyFinishedOwnedEventsAndRetainsClearTrail() {
        when(jdbc.update(anyString(), eq("owner-1"))).thenReturn(4);
        assertEquals(4, service.clearForOwner("owner-1"));
        var sql = ArgumentCaptor.forClass(String.class);
        verify(jdbc).update(sql.capture(), eq("owner-1"));
        assertTrue(sql.getValue().contains("actor_subject = ?"));
        assertTrue(sql.getValue().contains("actor_type IN ('OWNER', 'API_KEY')"));
        assertTrue(sql.getValue().contains("outcome <> 'STARTED'"));
        assertTrue(sql.getValue().contains("event_type <> 'AUDIT_CLEAR'"));
    }

    @Test void rejectsMissingOwnerBeforeDatabaseAccess() {
        assertThrows(IllegalArgumentException.class, () -> service.clearForOwner(null));
        assertThrows(IllegalArgumentException.class, () -> service.clearForOwner(" "));
        verifyNoInteractions(jdbc);
    }
}
