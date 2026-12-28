package com.kamalkavin96.backend.instabox.docker.websocket;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DockerConsoleTargetTest {
    private static final String MACHINE = "m_" + "a".repeat(26);
    private static final String CONTAINER = "a".repeat(64);
    private static final String CLI = "sudo -n docker --host unix:///var/run/docker.sock ";
    private static final String EXEC = CLI + "exec -it --env TERM=xterm-256color --env COLORTERM=truecolor ";

    private DockerConsoleTarget mode(String mode) {
        return DockerConsoleTarget.fromWire(MACHINE, CONTAINER, mode, null, null);
    }

    @Test void defaultBashAndShUseColorCapableTerminalWithoutRoot() {
        assertEquals(EXEC + "-- " + CONTAINER + " /bin/bash", mode("bash").command());
        assertEquals(EXEC + "-- " + CONTAINER + " /bin/sh", mode("sh").command());
        assertFalse(mode("bash").root());
    }

    @Test void rootBashAndShUseNumericUidAndGidWithoutPrivilegedFlag() {
        assertEquals(EXEC + "--user 0:0 -- " + CONTAINER + " /bin/bash", mode("root-bash").command());
        assertEquals(EXEC + "--user 0:0 -- " + CONTAINER + " /bin/sh", mode("root-sh").command());
        assertTrue(mode("root-bash").root());
        assertFalse(mode("root-bash").logs());
        assertFalse(mode("root-bash").command().contains("--privileged"));
    }

    @Test void logsNeverRequestRoot() {
        var target = DockerConsoleTarget.fromWire(MACHINE, CONTAINER, "logs", "500", "false");
        assertTrue(target.logs());
        assertFalse(target.root());
        assertFalse(target.command().contains("--env"));
        assertEquals(CLI + "logs --follow --tail 500 -- " + CONTAINER, target.command());
        assertEquals(CLI + "logs --follow --tail 200 --timestamps -- " + CONTAINER, mode("logs").command());
    }

    @Test void invalidModesOptionsAndCommandInjectionAreRejected() {
        for (String invalid : new String[]{"root", "root-logs", "Root-bash", "bash; id", "root-bash --privileged", "bash/../../sh", ""}) {
            assertThrows(IllegalArgumentException.class, () -> mode(invalid));
        }
        assertThrows(IllegalArgumentException.class, () ->
                DockerConsoleTarget.fromWire(MACHINE, CONTAINER + ";id", "root-bash", null, null));
        assertThrows(IllegalArgumentException.class, () ->
                DockerConsoleTarget.fromWire("invalid", CONTAINER, "root-bash", null, null));
        assertThrows(IllegalArgumentException.class, () ->
                DockerConsoleTarget.fromWire(MACHINE, CONTAINER, "logs", "999", null));
        assertThrows(IllegalArgumentException.class, () ->
                DockerConsoleTarget.fromWire(MACHINE, CONTAINER, "logs", "200; id", null));
        assertThrows(IllegalArgumentException.class, () ->
                DockerConsoleTarget.fromWire(MACHINE, CONTAINER, "logs", null, "bad"));
    }
}
