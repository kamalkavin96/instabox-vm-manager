package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.SshClientFactory;
import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.properties.SshSftpProperties;
import com.kamalkavin96.backend.ssh.session.SshSession;
import com.kamalkavin96.backend.ssh.session.SshSessionLease;
import com.kamalkavin96.backend.instabox.services.InstaboxSshReconciliationService;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;
import com.kamalkavin96.backend.ssh.sftp.SftpChannelLease;
import com.kamalkavin96.backend.ssh.sftp.SftpChannelPool;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

@Service
public class SshSftpService {
    private static final Logger log = LoggerFactory.getLogger(SshSftpService.class);
    private final SshConnectionRegistry registry;
    private final SshClientFactory clientFactory;
    private final InstaboxSshReconciliationService resolver;
    private final SshOnDemandSessionService onDemand;
    private final SshManagerProperties sshProperties;
    private final SshSftpProperties properties;
    private final Map<String, Entry> pools = new HashMap<>();
    private Semaphore global;
    private Semaphore transfers;
    private boolean closing;

    public SshSftpService(SshConnectionRegistry registry, SshClientFactory clientFactory,
            SshManagerProperties sshProperties, SshSftpProperties properties,
            InstaboxSshReconciliationService resolver, SshOnDemandSessionService onDemand) {
        this.registry = registry;
        this.clientFactory = clientFactory;
        this.sshProperties = sshProperties;
        this.properties = properties;
        this.resolver = resolver;
        this.onDemand = onDemand;
    }

    @PostConstruct
    void initialize() {
        if (properties.getMaxTransfersPerVm() >= properties.getMaxChannelsPerVm()
                || properties.getMaxConcurrentTransfers() >= properties.getMaxConcurrentChannels()) {
            throw new IllegalStateException("SFTP requires at least one reserved metadata channel");
        }
        global = new Semaphore(properties.getMaxConcurrentChannels());
        transfers = new Semaphore(properties.getMaxConcurrentTransfers());
    }

    /**
     * The adapter must supply the CURRENT authorized configuration.
     * Do not retry mutating operations automatically after a channel failure.
     */
    public SftpChannelLease open(SshConnectionConfig config, boolean transfer) throws IOException {
        if (!properties.isEnabled()) throw new VmUnavailableException("SFTP is disabled");
        if (!global.tryAcquire()) throw new VmBusyException("Global SFTP channel limit reached");
        if (transfer && !transfers.tryAcquire()) {
            global.release();
            throw new VmBusyException("Global SFTP transfer limit reached");
        }
        Entry entry = null;
        SshSessionLease lease = null;
        long started = System.nanoTime();
        try {
            entry = retain(config.vmId(), transfer, config.onDemand());
            lease = sharedLease(config);
            SshSession shared = lease == null ? null : lease.session();
            var channel = entry.pool.borrow(config, shared, transfer);
            Entry retained = entry;
            SshSessionLease held = lease;
            log.debug("SFTP lease acquired: vmId={}, shared={}, transfer={}, elapsedMs={}",
                    config.vmId(), shared != null, transfer, elapsedMs(started));
            return new SftpChannelLease(channel, reusable -> {
                try {
                    retained.pool.release(channel, transfer, reusable);
                } finally {
                    try { SshResourceUtils.closeQuietly(held); }
                    finally { release(retained, transfer); }
                }
            });
        } catch (IOException | RuntimeException exception) {
            SshResourceUtils.closeQuietly(lease);
            release(entry, transfer);
            throw exception;
        }
    }

    private SshSessionLease sharedLease(SshConnectionConfig requested) {
        if (!sshProperties.isEnabled()) return null;
        var existing = requested.onDemand() ? resolver.find(requested.vmId()) : registry.find(requested.vmId());
        if (existing.isEmpty()) return null; // independent SFTP credentials remain supported
        var managed = existing.get();
        if (!sameIdentity(managed.config(), requested)) return null;
        return onDemand.acquire(managed);
    }

    static boolean sameIdentity(SshConnectionConfig a, SshConnectionConfig b) {
        return Objects.equals(a.host(), b.host()) && a.port() == b.port()
                && Objects.equals(a.username(), b.username())
                && Objects.equals(a.authentication(), b.authentication())
                && Objects.equals(a.hostKey(), b.hostKey());
    }

    private Entry retain(String vmId, boolean transfer, boolean onDemand) {
        Entry evicted = null;
        Entry result;
        synchronized (pools) {
            if (closing) throw new VmUnavailableException("SFTP service is shutting down");
            result = pools.get(vmId);
            if (result == null) {
                if (pools.size() >= properties.getMaxCachedMachines()) {
                    var oldest = pools.entrySet().stream().filter(e -> e.getValue().users == 0)
                            .min((a, b) -> Long.compare(a.getValue().lastUsed, b.getValue().lastUsed))
                            .orElseThrow(() -> new VmBusyException("SFTP machine pool limit reached"));
                    evicted = pools.remove(oldest.getKey());
                }
                result = new Entry(vmId, onDemand, new SftpChannelPool(properties.getMaxChannelsPerVm(),
                        properties.getMaxTransfersPerVm(), clientFactory));
                pools.put(vmId, result);
            }
            if (result.users >= properties.getMaxChannelsPerVm()
                    || (transfer && result.transferUsers >= properties.getMaxTransfersPerVm())) {
                throw new VmBusyException("Machine SFTP channel limit reached");
            }
            result.users++;
            if (transfer) result.transferUsers++;
        }
        if (evicted != null) evicted.pool.close();
        return result;
    }

    private void release(Entry entry, boolean transfer) {
        try {
            if (entry != null) {
                boolean remove = false;
                synchronized (pools) {
                    entry.users--;
                    if (transfer) entry.transferUsers--;
                    entry.lastUsed = System.nanoTime();
                    if (entry.onDemand && entry.users == 0) remove = pools.remove(entry.vmId, entry);
                }
                if (remove) entry.pool.close();
            }
        } finally {
            if (transfer) transfers.release();
            global.release();
        }
    }

    @Scheduled(fixedDelayString = "${ssh.sftp.cleanup-interval-ms:30000}")
    public void reapIdle() {
        List<Entry> expired = new ArrayList<>();
        long cutoff = System.nanoTime() - TimeUnit.MILLISECONDS.toNanos(properties.getIdleTimeoutMs());
        synchronized (pools) {
            pools.values().removeIf(entry -> {
                if (entry.users != 0 || entry.lastUsed > cutoff) return false;
                expired.add(entry);
                return true;
            });
        }
        expired.forEach(entry -> entry.pool.close());
    }

    @PreDestroy
    public void close() {
        List<Entry> snapshot;
        synchronized (pools) {
            closing = true;
            snapshot = List.copyOf(pools.values());
            pools.clear();
        }
        snapshot.forEach(entry -> entry.pool.close());
    }

    private static long elapsedMs(long start) {
        return TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);
    }

    private static final class Entry {
        private final SftpChannelPool pool;
        private final String vmId;
        private final boolean onDemand;
        private int users;
        private int transferUsers;
        private long lastUsed = System.nanoTime();

        private Entry(String vmId, boolean onDemand, SftpChannelPool pool) {
            this.vmId = vmId;
            this.onDemand = onDemand;
            this.pool = pool;
        }
    }
}
