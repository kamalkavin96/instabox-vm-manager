package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.*;
import com.kamalkavin96.backend.ssh.enums.*;
import com.kamalkavin96.backend.ssh.exception.*;
import com.kamalkavin96.backend.ssh.executor.SshTaskExecutor;
import com.kamalkavin96.backend.ssh.model.*;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;
import net.schmizz.sshj.SSHClient;
import org.junit.jupiter.api.*;
import java.io.IOException;
import java.time.Instant;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SshOnDemandSessionServiceTest {
    private SshManagerProperties properties;
    private SshTaskExecutor executor;
    private SshConnectionRegistry registry;
    private SshClientFactory factory;
    private SshOnDemandSessionService service;

    @BeforeEach void setup() {
        properties = new SshManagerProperties();
        properties.setMaxActiveOnDemandSessions(1);
        properties.getCommand().setQueueTimeoutMs(1000);
        executor = new SshTaskExecutor(properties);
        registry = new SshConnectionRegistry(properties);
        factory = mock(SshClientFactory.class);
        service = new SshOnDemandSessionService(factory, executor, properties, registry);
    }

    @AfterEach void cleanup() {
        registry.stopAccepting();
        for (var connection : registry.findAll())
            SshResourceUtils.closeQuietly(connection.detach(true, true));
        executor.shutdown();
    }

    private SshConnectionConfig config(String id, String provider) {
        return new SshConnectionConfig(id, id, "example.invalid", 22, "user", true,
                new SshAuthenticationConfig(SshAuthType.NONE, null, null, null, null),
                new SshHostKeyConfig(HostKeyVerificationType.KNOWN_HOSTS, null, null),
                new SshTimeoutConfig(1000, 1000, 1000, 30),
                new SshRetryConfig(true, -1, 1000, 1000),
                new SshShellConfig(false, "xterm", 120, 40, 4096),
                new SshMachineMetadata(null, provider, null, null, null, null, null, null, null, null));
    }

    private SSHClient client() {
        SSHClient client = mock(SSHClient.class);
        when(client.isConnected()).thenReturn(true);
        when(client.isAuthenticated()).thenReturn(true);
        return client;
    }

    @Test void registrationAndIdleDoNotConnectOrRetry() {
        var vm = registry.register(config("vm", "INSTABOX"));
        assertFalse(vm.retryEligible(Instant.now()));
        assertTrue(registry.findPersistent().isEmpty());
        assertEquals(SshConnectionStatus.DISCONNECTED, vm.snapshot().status());
        assertNull(vm.currentSession());
        verifyNoInteractions(factory);
    }

    @Test void overlappingOperationsShareAndLastCloseReleasesPermit() throws Exception {
        var vm = registry.register(config("vm", "INSTABOX"));
        var other = registry.register(config("other", "INSTABOX"));
        var firstClient = client();
        var secondClient = client();
        when(factory.createClient(vm.config(), null)).thenReturn(firstClient);
        when(factory.createClient(other.config(), null)).thenReturn(secondClient);
        var first = service.acquire(vm);
        var second = service.acquire(vm);
        assertSame(first.session(), second.session());
        first.close();
        first.close();
        verify(firstClient, never()).close();
        assertEquals(SshConnectionStatus.CONNECTED, vm.snapshot().status());
        assertThrows(VmBusyException.class, () -> service.acquire(other));
        second.close();
        verify(firstClient, times(1)).close();
        assertNull(vm.currentSession());
        try (var lease = service.acquire(other)) {
            assertTrue(lease.session().isAlive());
        }
        verify(secondClient, times(1)).close();
        verify(factory, times(1)).createClient(vm.config(), null);
    }

    @Test void concurrentAcquisitionsUseOneHandshake() throws Exception {
        var vm = registry.register(config("vm", "INSTABOX"));
        var client = client();
        when(factory.createClient(vm.config(), null)).thenReturn(client);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var a = workers.submit(() -> service.acquire(vm));
            var b = workers.submit(() -> service.acquire(vm));
            try (var first = a.get(5, TimeUnit.SECONDS);
                 var second = b.get(5, TimeUnit.SECONDS)) {
                assertSame(first.session(), second.session());
                verify(factory, times(1)).createClient(vm.config(), null);
            }
        }
        verify(client, times(1)).close();
    }

    @Test void failedAuthenticationReleasesCapacityAndDoesNotRetry() throws Exception {
        var vm = registry.register(config("vm", "INSTABOX"));
        var client = client();
        when(factory.createClient(vm.config(), null)).thenThrow(new IOException("failed")).thenReturn(client);
        assertThrows(VmUnavailableException.class, () -> service.acquire(vm));
        assertFalse(vm.retryEligible(Instant.now()));
        assertNull(vm.currentSession());
        assertNotNull(vm.snapshot().lastError());
        try (var lease = service.acquire(vm)) { assertTrue(lease.session().isAlive()); }
        verify(client, times(1)).close();
        verify(factory, times(2)).createClient(vm.config(), null);
    }

    @Test void forcedDisconnectAndStaleLeaseCannotCloseNewGeneration() throws Exception {
        var vm = registry.register(config("vm", "INSTABOX"));
        var firstClient = client();
        var secondClient = client();
        when(factory.createClient(vm.config(), null)).thenReturn(firstClient, secondClient);
        var first = service.acquire(vm);
        SshResourceUtils.closeQuietly(vm.detach(true, false));
        verify(firstClient).close();
        assertThrows(VmUnavailableException.class, () -> service.acquire(vm));
        vm.enable();
        try (var second = service.acquire(vm)) {
            first.close();
            assertSame(second.session(), vm.currentSession());
            verify(secondClient, never()).close();
        }
        verify(secondClient).close();
    }

    @Test void configInvalidationRetiresOldConnectionWithoutOpeningAnother() throws Exception {
        var vm = registry.register(config("vm", "INSTABOX"));
        var client = client();
        when(factory.createClient(vm.config(), null)).thenReturn(client);
        var lease = service.acquire(vm);
        registry.invalidateOnDemand("vm");
        assertNotSame(vm, registry.require("vm"));
        assertThrows(VmUnavailableException.class, () -> service.acquire(vm));
        assertNull(registry.require("vm").currentSession());
        lease.close();
        verify(client, times(1)).close();
        verify(factory, times(1)).createClient(vm.config(), null);
    }

    @Test void otherProvidersKeepLegacyLifecycle() {
        var vm = registry.register(config("other", "ORACLE"));
        assertFalse(vm.config().onDemand());
        assertTrue(vm.retryEligible(Instant.now()));
        assertEquals(java.util.List.of(vm), registry.findPersistent());
        assertThrows(VmUnavailableException.class, () -> service.acquire(vm));
        verifyNoInteractions(factory);
    }
}
