package com.kamalkavin96.backend.instabox.software;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SoftwareActionCommandsTest {
    @Test void packageActionsUseSimulationAndRejectModifiers() {
        var update = SoftwareActionCommands.plan("installed", "upgrade", "nginx", null);
        assertTrue(update.command().contains("--no-remove --only-upgrade install -- 'nginx'"));
        assertTrue(update.simulation().contains("apt-get -s"));
        assertTrue(update.mutating());
        assertTrue(SoftwareActionCommands.plan("manual", "purge", "nginx", null).typedConfirmation());
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("installed", "remove", "nginx+", null));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("manual", "upgrade", "nginx; id", null));
        assertNotNull(SoftwareActionCommands.plan("installed", "upgrade", "g++:amd64", null).simulation());
    }
    @Test void servicesUseFixedActionsAndRejectWildcardOrTemplateRuntime() {
        var restart = SoftwareActionCommands.plan("services", "restart", "nginx.service", null);
        assertTrue(restart.command().contains("systemctl --no-pager restart -- 'nginx.service'"));
        assertTrue(restart.typedConfirmation());
        assertFalse(SoftwareActionCommands.plan("services", "details", "nginx.service", null).mutating());
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("services", "stop", "*.service", null));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("services", "start", "foo@.service", null));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("services", "arbitrary", "ssh.service", null));
    }
    @Test void localActionsCannotTraverseAndNeverRecursivelyDelete() {
        var remove = SoftwareActionCommands.plan("local", "delete", "/opt/a tool", null);
        assertTrue(remove.command().contains("rmdir -- '/opt/a tool'"));
        assertFalse(remove.command().contains("rm -r"));
        assertFalse(remove.command().contains("sudo"));
        var rename = SoftwareActionCommands.plan("local", "rename", "/opt/a'b", "new name");
        assertTrue(rename.command().contains("mv -T -n"));
        assertTrue(rename.command().contains("'a'") || rename.command().contains("a'\"'\"'b"));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("local", "delete", "/opt/../etc", null));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("local", "delete", "/opt", null));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("local", "rename", "/opt/foo", "../etc"));
    }
    @Test void globalAptActionsAreExplicitAndCategorized() {
        assertTrue(SoftwareActionCommands.plan("installed", "clean-cache", "@apt", null).typedConfirmation());
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("installed", "clean-cache", "nginx", null));
        assertThrows(IllegalArgumentException.class, () -> SoftwareActionCommands.plan("local", "upgrade", "/opt/tool", null));
    }
}
