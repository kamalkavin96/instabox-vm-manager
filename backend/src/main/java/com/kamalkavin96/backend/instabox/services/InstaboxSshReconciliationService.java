package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.source.InstaboxVmSource;
import com.kamalkavin96.backend.ssh.connection.ManagedSshConnection;
import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.mapper.SshConfigurationMapper;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.HashSet;
import java.util.NoSuchElementException;
import java.util.Optional;

/** Authoritative DB metadata is refreshed only by a requesting operation. Never opens SSH. */
@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxSshReconciliationService {
    private final InstaboxVmSource source;
    private final SshConnectionRegistry registry;
    private final SshConfigurationMapper mapper;
    private final SshManagerProperties properties;
    private final Object metadataLock = new Object();
    private long revision;

    @TransactionalEventListener(fallbackExecution = true)
    public void configChanged(InstaboxSshConfigChanged event) {
        synchronized (metadataLock) {
            revision++;
            if (event.removed()) registry.removeOnDemand(event.vmId());
            else registry.invalidateOnDemand(event.vmId());
        }
    }

    public Optional<ManagedSshConnection> find(String vmId) {
        for (int tries = 0; tries < 3; tries++) {
            long observed;
            synchronized (metadataLock) {
                var existing = registry.find(vmId);
                if (existing.isPresent() && !existing.get().config().onDemand()) return existing;
                if (!properties.isEnabled() || !registry.isAccepting()) return Optional.empty();
                observed = revision;
            }
            // Do not hold metadataLock during DB access. An after-commit listener may
            // hold its own database connection while invalidating the registry.
            var desired = source.find(vmId).map(mapper::toConfig);
            synchronized (metadataLock) {
                if (observed != revision) continue;
                if (desired.isEmpty()) {
                    registry.removeOnDemand(vmId);
                    return Optional.empty();
                }
                return Optional.of(registry.upsertOnDemand(desired.get()));
            }
        }
        throw new VmBusyException("SSH configuration is changing; retry the request");
    }

    public ManagedSshConnection resolve(String vmId) {
        return find(vmId).orElseThrow(() -> new NoSuchElementException("SSH configuration not found: " + vmId));
    }

    /** Explicit inventory/bulk request. No cron, no health probes, no per-VM tasks. */
    public void refreshAll() {
        for (int tries = 0; tries < 3; tries++) {
            long observed;
            synchronized (metadataLock) {
                if (!properties.isEnabled() || !registry.isAccepting()) return;
                observed = revision;
            }
            var desired = source.load();
            synchronized (metadataLock) {
                if (observed != revision) continue;
                if (!registry.isAccepting()) return;
                var ids = new HashSet<String>();
                for (var dto : desired) ids.add(dto.getVmId());
                for (var current : registry.findAll())
                    if (current.config().onDemand() && !ids.contains(current.config().vmId()))
                        registry.removeOnDemand(current.config().vmId());
                for (var dto : desired) {
                    try {
                        registry.upsertOnDemand(mapper.toConfig(dto));
                    } catch (RuntimeException e) {
                        log.warn("SSH metadata refresh failed: vmId={}, type={}", dto.getVmId(), e.getClass().getSimpleName());
                    }
                }
                return;
            }
        }
        throw new VmBusyException("SSH configuration is changing; retry the request");
    }
}
