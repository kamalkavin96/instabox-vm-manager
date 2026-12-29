package com.kamalkavin96.backend.security.config;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SshWebSocketCapacityTest {
    private HardeningProperties withCapacity(int sockets) {
        var auth = new AuthProperties("owner@example.com", "", "http://localhost:8080");
        return new HardeningProperties(auth, false, false,
                "http://localhost:8080/login/oauth2/code/google", "none", false,
                6000, 600, 20, 120, 600, 90, 28800, sockets);
    }

    @Test void operatorCanSetCapacityAboveLegacyLimit() {
        assertEquals(128, withCapacity(128).maxSockets);
        assertEquals(512, withCapacity(512).maxSockets);
    }

    @Test void capacityMustRemainPositive() {
        assertThrows(IllegalArgumentException.class, () -> withCapacity(0));
        assertThrows(IllegalArgumentException.class, () -> withCapacity(-1));
    }
}
