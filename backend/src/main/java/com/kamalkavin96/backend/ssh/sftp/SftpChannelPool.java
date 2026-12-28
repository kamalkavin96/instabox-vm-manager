package com.kamalkavin96.backend.ssh.sftp;

import com.kamalkavin96.backend.ssh.connection.SshClientFactory;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;
import com.kamalkavin96.backend.ssh.session.SshSession;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;
import net.schmizz.sshj.sftp.SFTPClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.Deque;
import java.util.Set;

/** One machine, one transport generation, bounded exclusive channels.
 * The pool owns a dedicated transport only when it created one.
 * All state is guarded by this pool's monitor (never the service's map lock).
 */
public final class SftpChannelPool implements AutoCloseable {
    private static final Logger log = LoggerFactory.getLogger(SftpChannelPool.class);
    private final int maxChannels;
    private final int maxTransfers;
    private final SshClientFactory factory;

    private final Deque<SFTPClient> idle = new ArrayDeque<>();
    private final Set<SFTPClient> borrowed = new HashSet<>();
    private SshSession transport;
    private SshConnectionConfig dedicatedConfig;
    private boolean ownsTransport;
    private boolean onDemand;
    private boolean closed;
    private int activeTransfers;

    public SftpChannelPool(int maxChannels, int maxTransfers, SshClientFactory factory) {
        this.maxChannels = maxChannels;
        this.maxTransfers = maxTransfers;
        this.factory = factory;
    }

    /** Caller retains a service-level reservation throughout the lease. */
    public synchronized SFTPClient borrow(SshConnectionConfig config, SshSession shared, boolean transfer)
            throws IOException {
        if (closed) throw new IOException("SFTP pool closed");
        // A configuration or SSH generation change invalidates all old channels.
        boolean sameTransport = transport != null && transport.isAlive()
                && (shared != null ? !ownsTransport && transport == shared
                      : ownsTransport && config.equals(dedicatedConfig));
        if (!sameTransport && transport != null) {
            // A new credential/session generation must not terminate another transfer.
            if (onDemand && !borrowed.isEmpty())
                throw new VmBusyException("SFTP connection changed; active operations must finish");
            reset();
        }

        if (borrowed.size() >= maxChannels || (transfer && activeTransfers >= maxTransfers)) {
            throw new VmBusyException("Machine SFTP channel limit reached");
        }
        if (transport == null) {
            onDemand = config.onDemand();
            if (shared != null) {
                shared.ensureAlive();
                transport = shared;
                ownsTransport = false;
            } else {
                transport = new SshSession(factory.createClient(config, null), config);
                ownsTransport = true;
                dedicatedConfig = config;
                log.debug("SFTP dedicated transport created: vmId={}", config.vmId());
            }
        }

        SFTPClient channel;
        while ((channel = idle.pollFirst()) != null) {
            if (channelOpen(channel)) break;
            SshResourceUtils.closeQuietly(channel);
        }
        if (channel == null) {
            try {
                channel = transport.openSftpChannel();
            } catch (IOException | RuntimeException e) {
                if (onDemand && borrowed.isEmpty()) reset();
                throw e;
            }
            log.debug("SFTP channel created: vmId={}, shared={}", config.vmId(), !ownsTransport);
        }
        borrowed.add(channel);
        if (transfer) activeTransfers++;
        return channel;
    }

    public synchronized void release(SFTPClient channel, boolean transfer, boolean reusable) {
        // reset() already closed and removed old-generation leases. Don't
        // alter the new generation's counters when an old lease finishes.
        if (!borrowed.remove(channel)) return;
        if (transfer) activeTransfers--;
        if (onDemand) {
            SshResourceUtils.closeQuietly(channel);
            if (borrowed.isEmpty()) reset(); // closes dedicated transport, or drops shared reference
            return;
        }
        if (!closed && reusable && transport != null && transport.isAlive() && channelOpen(channel)) {
            idle.addFirst(channel);
        } else {
            SshResourceUtils.closeQuietly(channel);
            // For a failed dedicated channel with no other activity, discard
            // the transport too so the next request can establish a fresh one.
            if (ownsTransport && borrowed.isEmpty() && idle.isEmpty()) reset();
        }
    }

    private boolean channelOpen(SFTPClient channel) {
        return channel.getSFTPEngine().getSubsystem().isOpen();
    }

    private void reset() {
        idle.forEach(SshResourceUtils::closeQuietly);
        borrowed.forEach(SshResourceUtils::closeQuietly);
        idle.clear();
        borrowed.clear();
        activeTransfers = 0;
        if (ownsTransport) SshResourceUtils.closeQuietly(transport);
        transport = null;
        dedicatedConfig = null;
        ownsTransport = false;
        onDemand = false;
    }

    @Override
    public synchronized void close() {
        closed = true;
        reset();
    }
}
