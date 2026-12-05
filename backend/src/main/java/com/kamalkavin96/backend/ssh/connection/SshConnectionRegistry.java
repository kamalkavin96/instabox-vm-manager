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

    private boolean accepting = true;

    public synchronized ManagedSshConnection register(SshConnectionConfig config) {

        return registerAll(List.of(config)).getFirst();
    }

    public synchronized List<ManagedSshConnection> registerAll(
            List<SshConnectionConfig> configs) {

        ensureAccepting();

        if (configs.size() > properties.getMaxConnections() - connections.size()) {

            throw new IllegalStateException("Maximum registered connections exceeded");
        }

        Set<String> identifiers = new HashSet<>();

        for (SshConnectionConfig config : configs) {

            if (!identifiers.add(config.vmId()) || connections.containsKey(config.vmId())) {

                throw new IllegalArgumentException(
                        "Duplicate connection: " + config.vmId());
            }
        }

        List<ManagedSshConnection> registered = configs.stream()
                .map(this::createConnection)
                .toList();

        registered.forEach(connection -> connections.put(
                connection.config().vmId(),
                connection));

        return registered;
    }

    private ManagedSshConnection createConnection(
            SshConnectionConfig config) {

        return new ManagedSshConnection(
                config,
                properties.getEventHistoryLimit(),
                properties.getMaxConcurrentCommandsPerVm());
    }

    public synchronized ManagedSshConnection require(String vmId) {

        ManagedSshConnection connection = connections.get(vmId);

        if (connection == null) {

            throw new NoSuchElementException(
                    "Connection not found: " + vmId);
        }

        return connection;
    }

    public synchronized ManagedSshConnection remove(String vmId) {

        ManagedSshConnection connection = require(vmId);

        connections.remove(vmId);

        return connection;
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
    }

    private void ensureAccepting() {

        if (!accepting) {

            throw new IllegalStateException(
                    "SSH registry is shutting down");
        }
    }
}