package com.kamalkavin96.backend.ssh.sftp;

import com.kamalkavin96.backend.ssh.connection.SshClientFactory;
import com.kamalkavin96.backend.ssh.enums.*;
import com.kamalkavin96.backend.ssh.model.*;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.sftp.SFTPClient;
import org.junit.jupiter.api.Test;
import java.io.IOException;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class SftpOnDemandPoolTest {
    private SshConnectionConfig config() {
        return new SshConnectionConfig("vm", "vm", "example.invalid", 22, "user", true,
                new SshAuthenticationConfig(SshAuthType.NONE, null, null, null, null),
                new SshHostKeyConfig(HostKeyVerificationType.KNOWN_HOSTS, null, null),
                new SshTimeoutConfig(1000, 1000, 1000, 30),
                new SshRetryConfig(false, 0, 1000, 1000),
                new SshShellConfig(false, "xterm", 120, 40, 4096),
                new SshMachineMetadata(null, "INSTABOX", null, null, null, null, null, null, null, null));
    }
    private SSHClient client() {
        var client = mock(SSHClient.class);
        when(client.isConnected()).thenReturn(true);
        when(client.isAuthenticated()).thenReturn(true);
        return client;
    }
    @Test void dedicatedTransportClosesAfterLastBorrowEvenWhenReusable() throws Exception {
        var config = config();
        var factory = mock(SshClientFactory.class);
        var client = client();
        var a = mock(SFTPClient.class);
        var b = mock(SFTPClient.class);
        when(factory.createClient(config, null)).thenReturn(client);
        when(client.newSFTPClient()).thenReturn(a,b);
        try (var pool = new SftpChannelPool(3, 2, factory)) {
            assertSame(a, pool.borrow(config, null, false));
            assertSame(b, pool.borrow(config, null, true));
            pool.release(a,false,true);
            verify(a).close();
            verify(client, never()).close();
            pool.release(b,true,true);
            verify(b).close();
            verify(client).close();
        }
        verify(client, times(1)).close();
    }
    @Test void failedChannelOpenClosesDedicatedTransport() throws Exception {
        var config = config();
        var factory = mock(SshClientFactory.class);
        var client = client();
        when(factory.createClient(config, null)).thenReturn(client);
        when(client.newSFTPClient()).thenThrow(new IOException("channel failure"));
        try (var pool = new SftpChannelPool(3, 2, factory)) {
            assertThrows(IOException.class, () -> pool.borrow(config,null,false));
            verify(client).close();
        }
        verify(client, times(1)).close();
    }
}
