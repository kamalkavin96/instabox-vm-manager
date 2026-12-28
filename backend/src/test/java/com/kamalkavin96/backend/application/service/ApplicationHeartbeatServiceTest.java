package com.kamalkavin96.backend.application.service;

import org.junit.jupiter.api.Test;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class ApplicationHeartbeatServiceTest {
    private final Instant now = Instant.parse("2026-01-01T00:01:00Z");

    @Test void missingHeartbeatIsUnhealthy() {
        var response = ApplicationHeartbeatService.statusAt(null, now);
        assertFalse(response.healthy());
        assertNull(response.lastHeartbeatAt());
    }

    @Test void freshHeartbeatIsHealthy() {
        assertTrue(ApplicationHeartbeatService.statusAt(now.minusSeconds(59), now).healthy());
    }

    @Test void exactlyOneMinuteIsStillHealthy() {
        assertTrue(ApplicationHeartbeatService.statusAt(now.minusSeconds(60), now).healthy());
    }

    @Test void olderThanOneMinuteIsUnhealthy() {
        var response = ApplicationHeartbeatService.statusAt(
                now.minusSeconds(60).minusMillis(1), now);
        assertFalse(response.healthy());
        assertEquals("2025-12-31T23:59:59.999Z", response.lastHeartbeatAt());
        assertEquals(now.toString(), response.checkedAt());
    }
}
