package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.ManagedSshConnection;
import com.kamalkavin96.backend.ssh.connection.SshClientFactory;
import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.executor.SshTaskExecutor;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.session.SshSession;
import com.kamalkavin96.backend.ssh.session.SshSessionLease;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

/** One live transport per active VM; zero idle transports. No scheduled work. */
@Service
public class SshOnDemandSessionService {
    private static final Logger log = LoggerFactory.getLogger(SshOnDemandSessionService.class);
    private final SshClientFactory factory;
    private final SshTaskExecutor executor;
    private final SshManagerProperties properties;
    private final SshConnectionRegistry registry;
    private final Semaphore active;

    public SshOnDemandSessionService(SshClientFactory factory, SshTaskExecutor executor,
                                    SshManagerProperties properties, SshConnectionRegistry registry) {
        this.factory = factory;
        this.executor = executor;
        this.properties = properties;
        this.registry = registry;
        this.active = new Semaphore(properties.getMaxActiveOnDemandSessions(), true);
    }

    public SshSessionLease acquire(ManagedSshConnection connection) {
        if (!properties.isEnabled() || !registry.isAccepting())
            throw new VmUnavailableException("SSH service unavailable");
        if (!connection.config().onDemand())
            return new SshSessionLease(connection.requireSession(), () -> {});

        var lock = connection.acquisitionLock();
        boolean locked = false;
        try {
            locked = lock.tryLock(properties.getCommand().getQueueTimeoutMs(), TimeUnit.MILLISECONDS);
            if (!locked) throw new VmBusyException("VM connection is busy");
            if (!connection.isEnabled()) throw new VmUnavailableException("SSH connection disabled");
            var existing = connection.borrowOnDemand();
            if (existing != null) return lease(connection, existing);
            var stale = connection.currentSession();
            if (stale != null) SshResourceUtils.closeQuietly(connection.detachIfCurrent(stale));
            return open(connection);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new VmUnavailableException("SSH acquisition interrupted");
        } finally {
            if (locked) lock.unlock();
        }
    }

    private SshSessionLease open(ManagedSshConnection connection) throws InterruptedException {
        boolean activePermit = false, handshake = false, published = false;
        long attempt = -1;
        SshSession session = null;
        try {
            activePermit = active.tryAcquire(properties.getCommand().getQueueTimeoutMs(), TimeUnit.MILLISECONDS);
            if (!activePermit) throw new VmBusyException("Active SSH session limit reached");
            handshake = executor.acquireConnection();
            if (!handshake) throw new VmBusyException("SSH connection handshake limit reached");
            if (!registry.isAccepting()) throw new VmUnavailableException("SSH service unavailable");
            attempt = connection.beginAttempt();
            if (attempt < 0) throw new VmUnavailableException("SSH connection no longer available");
            // SSH authentication itself is the connection test. No extra periodic probe.
            session = new SshSession(factory.createClient(connection.config(), null),
                    connection.config(), active::release);
            activePermit = false; // now owned by session.close(), including forced disconnect
            published = connection.publishLeased(attempt, session);
            if (!published) throw new VmUnavailableException("SSH connection changed during authentication");
            return lease(connection, session);
        } catch (IOException | RuntimeException e) {
            if (attempt >= 0) connection.fail(attempt, e.getClass().getSimpleName(), null);
            if (e instanceof VmBusyException busy) throw busy;
            if (e instanceof VmUnavailableException unavailable) throw unavailable;
            log.warn("On-demand SSH failed: vmId={}, type={}", connection.config().vmId(), e.getClass().getSimpleName());
            throw new VmUnavailableException("Unable to establish SSH connection");
        } finally {
            if (!published) SshResourceUtils.closeQuietly(session);
            if (handshake) executor.releaseConnection();
            if (activePermit) active.release();
        }
    }

    private SshSessionLease lease(ManagedSshConnection connection, SshSession session) {
        return new SshSessionLease(session, () ->
                SshResourceUtils.closeQuietly(connection.releaseOnDemand(session)));
    }
}
