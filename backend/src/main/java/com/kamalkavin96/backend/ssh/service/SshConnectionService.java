package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.*;
import com.kamalkavin96.backend.instabox.services.InstaboxSshReconciliationService;
import com.kamalkavin96.backend.ssh.dto.response.SshConnectionStatusDto;
import com.kamalkavin96.backend.ssh.executor.SshTaskExecutor;
import com.kamalkavin96.backend.ssh.mapper.SshStatusMapper;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class SshConnectionService {
    private final SshConnectionRegistry registry;
    private final SshConnectionAttempt connectionAttempt;
    private final SshTaskExecutor executor;
    private final SshStatusMapper statusMapper;
    private final SshManagerProperties properties;
    private final InstaboxSshReconciliationService resolver;
    private final SshOnDemandSessionService onDemand;

    public SshConnectionStatusDto connect(String vmId) {
        var connection = resolver.resolve(vmId);
        connection.enable();
        if (connection.config().onDemand()) {
            try (var lease = onDemand.acquire(connection)) { /* authenticate on request */ }
        } else schedule(connection);
        return statusMapper.toStatus(connection.snapshot());
    }

    public SshConnectionStatusDto disconnect(String vmId) {
        var connection = resolver.resolve(vmId);
        var previous = connection.detach(true, false);
        SshResourceUtils.closeQuietly(previous);
        return statusMapper.toStatus(connection.snapshot());
    }

    public SshConnectionStatusDto reconnect(String vmId) {
        var connection = resolver.resolve(vmId);
        if (connection.snapshot().connecting()) {
            return statusMapper.toStatus(connection.snapshot());
        }
        var previous = connection.detach(false, false);
        SshResourceUtils.closeQuietly(previous);
        connection.enable();
        if (connection.config().onDemand()) {
            try (var lease = onDemand.acquire(connection)) { /* authenticate on request */ }
        } else schedule(connection);
        return statusMapper.toStatus(connection.snapshot());
    }

    public boolean schedule(ManagedSshConnection connection) {
        if (connection.config().onDemand() || !properties.isEnabled() || !registry.isAccepting() || !executor.tryAcquireConnection()) {
            return false;
        }
        long attempt = connection.beginAttempt();
        if (attempt < 0) {
            executor.releaseConnection();
            return false;
        }
        try {
            executor.submit(() -> {
                try {
                    connectionAttempt.execute(connection, attempt);
                } finally {
                    executor.releaseConnection();
                }
            });
            return true;
        } catch (RuntimeException exception) {
            connection.fail(attempt, "Connection task rejected", Instant.now().plusSeconds(5));
            executor.releaseConnection();
            return false;
        }
    }

    public void reconcile() {
        if (!properties.isEnabled() || !registry.isAccepting()) {
            return;
        }
        for (var connection : registry.findPersistent()) {
            if (connection.config().onDemand()) continue;
            var current = connection.currentSession();
            if (current != null && !current.isAlive()) {
                var detached = connection.detachIfCurrent(current);
                SshResourceUtils.closeQuietly(detached);
            }
            if (properties.getRetry().isEnabled() && connection.retryEligible(Instant.now())) {
                schedule(connection);
            }
        }
    }
}
