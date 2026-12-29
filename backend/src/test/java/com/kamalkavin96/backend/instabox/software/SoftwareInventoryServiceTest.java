package com.kamalkavin96.backend.instabox.software;

import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class SoftwareInventoryServiceTest {
    private static SshCommandResult result(String output, boolean truncated) {
        return SshCommandResult.builder().stdout(output).exitCode(0).success(true)
                .outputTruncated(truncated).build();
    }

    @Test void categoryCannotInjectACommand() {
        SshSessionManager ssh = mock(SshSessionManager.class);
        var service = new SoftwareInventoryService(ssh);
        assertThrows(ResponseStatusException.class, () -> service.inventory("vm", "manual;id"));
        verifyNoInteractions(ssh);
    }

    @Test void usesFixedNonpersistentInstaboxCommandAndReportsTruncation() throws IOException {
        SshSessionManager ssh = mock(SshSessionManager.class);
        when(ssh.executeInstabox(eq("vm-123"), any(SshCommandRequest.class)))
                .thenReturn(result("ii \tgood\t1\tall\tutils\npartial", true));
        var response = new SoftwareInventoryService(ssh).inventory("vm-123", "installed");
        assertTrue(response.truncated());
        assertEquals(1, response.items().size());
        assertFalse(response.warnings().isEmpty());
        verify(ssh).executeInstabox(eq("vm-123"), argThat(request ->
                !request.isPersistent() && SoftwareInventoryService.INSTALLED.equals(request.getCommand())));
    }

    @Test void manualNamesRemainAvailableWhenMetadataFails() throws IOException {
        SshSessionManager ssh = mock(SshSessionManager.class);
        when(ssh.executeInstabox(eq("vm"), any(SshCommandRequest.class)))
                .thenReturn(result("nginx\n", false)).thenThrow(new IOException("network"));
        var response = new SoftwareInventoryService(ssh).inventory("vm", "manual");
        assertEquals("nginx", response.items().getFirst().name());
        assertNull(response.items().getFirst().version());
        assertFalse(response.warnings().isEmpty());
    }
}
