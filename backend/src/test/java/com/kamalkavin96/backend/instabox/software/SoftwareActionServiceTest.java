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

class SoftwareActionServiceTest {
    private static SshCommandResult ok(String output) {
        return SshCommandResult.builder().stdout(output).stderr("").exitCode(0).success(true).build();
    }
    private static SoftwareActionService.Request req(boolean preview, boolean confirmed, String token) {
        return new SoftwareActionService.Request("upgrade", "nginx", null, preview, confirmed, null, token);
    }
    @Test void refusesMissingConfirmationBeforeCallingSsh() {
        SshSessionManager ssh = mock(SshSessionManager.class);
        var service = new SoftwareActionService(ssh);
        assertThrows(ResponseStatusException.class, () -> service.execute("vm", "installed", req(false, false, null)));
        verifyNoInteractions(ssh);
    }
    @Test void previewAndApplyRecheckSamePlan() throws IOException {
        SshSessionManager ssh = mock(SshSessionManager.class);
        when(ssh.executeInstabox(eq("vm"), any(SshCommandRequest.class)))
                .thenReturn(ok("ii \n"), ok("Inst nginx\n"), ok("ii \n"), ok("Inst nginx\n"), ok("complete"));
        var service = new SoftwareActionService(ssh);
        var preview = service.execute("vm", "installed", req(true, false, null));
        assertTrue(preview.success());
        assertNotNull(preview.planToken());
        var applied = service.execute("vm", "installed", req(false, true, preview.planToken()));
        assertTrue(applied.success());
        verify(ssh, times(5)).executeInstabox(eq("vm"), any(SshCommandRequest.class));
    }
    @Test void changedPlanCannotApply() throws IOException {
        SshSessionManager ssh = mock(SshSessionManager.class);
        when(ssh.executeInstabox(eq("vm"), any(SshCommandRequest.class)))
                .thenReturn(ok("ii \n"), ok("Inst nginx\n"), ok("ii \n"), ok("Inst nginx\nInst dependency\n"));
        var service = new SoftwareActionService(ssh);
        var preview = service.execute("vm", "installed", req(true, false, null));
        assertThrows(ResponseStatusException.class, () -> service.execute("vm", "installed", req(false, true, preview.planToken())));
        verify(ssh, times(4)).executeInstabox(eq("vm"), any(SshCommandRequest.class));
    }
}
