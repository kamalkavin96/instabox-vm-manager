package com.kamalkavin96.backend.ssh.connection;

import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.*;

@Component
@RequiredArgsConstructor
public class SshConnectionRegistry {
    private final SshManagerProperties properties;
    private final Map<String, ManagedSshConnection> connections = new LinkedHashMap<>();
    private final Set<ManagedSshConnection> persistent = new LinkedHashSet<>();
    private boolean accepting = true;

    public synchronized ManagedSshConnection register(SshConnectionConfig config) {
        return registerAll(List.of(config)).getFirst();
    }

    public synchronized List<ManagedSshConnection> registerAll(List<SshConnectionConfig> configs) {
        ensureAccepting();
        if (configs.size() > properties.getMaxConnections() - connections.size()) {
            throw new IllegalStateException("Maximum registered connections exceeded");
        }
        Set<String> identifiers = new HashSet<>();
        for (SshConnectionConfig config : configs) {
            if (!identifiers.add(config.vmId()) || connections.containsKey(config.vmId())) {
                throw new IllegalArgumentException("Duplicate connection: " + config.vmId());
            }
        }
        List<ManagedSshConnection> registered = configs.stream().map(this::createConnection).toList();
        registered.forEach(connection -> {
            connections.put(connection.config().vmId(), connection);
            if (!connection.config().onDemand()) persistent.add(connection);
        });
        return registered;
    }

    private ManagedSshConnection createConnection(SshConnectionConfig config) {
        return new ManagedSshConnection(
                config, properties.getEventHistoryLimit(), properties.getMaxConcurrentCommandsPerVm());
    }

    public synchronized Optional<ManagedSshConnection> find(String vmId) {
        return Optional.ofNullable(connections.get(vmId));
    }

    /** Replaces DB-managed metadata atomically without opening a connection. */
    public ManagedSshConnection upsertOnDemand(SshConnectionConfig config) {
        ManagedSshConnection replacement;
        com.kamalkavin96.backend.ssh.session.SshSession previous = null;
        synchronized (this) {
            ensureAccepting();
            var old = connections.get(config.vmId());
            if (old == null) return register(config);
            if (!old.config().onDemand() || old.config().equals(config)) return old;
            replacement = createConnection(config);
            if (!old.isEnabled()) replacement.detach(true, false);
            previous = old.detach(true, true);
            connections.put(config.vmId(), replacement);
        }
        com.kamalkavin96.backend.ssh.util.SshResourceUtils.closeQuietly(previous);
        return replacement;
    }

    public void invalidateOnDemand(String vmId) {
        com.kamalkavin96.backend.ssh.session.SshSession previous;
        synchronized (this) {
            if (!accepting) return;
            var old = connections.get(vmId);
            if (old == null || !old.config().onDemand()) return;
            // Replace the identity, not just its transport: queued requests
            // holding the old object must not authenticate with stale credentials.
            var replacement = createConnection(old.config());
            if (!old.isEnabled()) replacement.detach(true, false);
            previous = old.detach(true, true);
            connections.put(vmId, replacement);
        }
        com.kamalkavin96.backend.ssh.util.SshResourceUtils.closeQuietly(previous);
    }

    public void removeOnDemand(String vmId) {
        com.kamalkavin96.backend.ssh.session.SshSession previous;
        synchronized (this) {
            var old = connections.get(vmId);
            if (old == null || !old.config().onDemand()) return;
            connections.remove(vmId);
            previous = old.detach(true, true);
        }
        com.kamalkavin96.backend.ssh.util.SshResourceUtils.closeQuietly(previous);
    }

    public synchronized ManagedSshConnection require(String vmId) {
        ManagedSshConnection connection = connections.get(vmId);
        if (connection == null) {
            throw new NoSuchElementException("Connection not found: " + vmId);
        }
        return connection;
    }

    public synchronized ManagedSshConnection remove(String vmId) {
        ManagedSshConnection connection = require(vmId);
        connections.remove(vmId);
        persistent.remove(connection);
        return connection;
    }

    public synchronized List<ManagedSshConnection> findPersistent() {
        return List.copyOf(persistent);
    }

    public synchronized List<ManagedSshConnection> findAll() {
        return List.copyOf(connections.values());
    }

    public synchronized boolean contains(String vmId) {
        return connections.containsKey(vmId);
    }

    public synchronized int size() {
        return connections.size();
    }

    public synchronized void stopAccepting() {
        accepting = false;
    }

    public synchronized boolean isAccepting() {
        return accepting;
    }

    public synchronized void clear() {
        connections.clear();
        persistent.clear();
    }

    private void ensureAccepting() {
        if (!accepting) {
            throw new IllegalStateException("SSH registry is shutting down");
        }
    }
}
