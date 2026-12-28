package com.kamalkavin96.backend.ssh.connection;

import com.kamalkavin96.backend.ssh.dto.response.SshEventDto;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.model.*;
import com.kamalkavin96.backend.ssh.session.SshSession;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.Semaphore;
import java.util.concurrent.locks.ReentrantLock;

public final class ManagedSshConnection {
    private final SshConnectionConfig config;
    private final SshEventHistory history;
    private final Semaphore commandPermits;
    private final ReentrantLock acquisitionLock = new ReentrantLock(true);
    private int activeLeases;
    private SshSession session;
    private boolean enabled;
    private boolean removed;
    private boolean connecting;
    private long attemptSequence;
    private int retryAttempts;
    private String lastError;
    private Instant lastErrorAt;
    private Instant connectedAt;
    private Instant lastDisconnectedAt;
    private Instant nextRetryAt;

    public ManagedSshConnection(SshConnectionConfig config, int eventLimit, int commandLimit) {
        this.config = config;
        this.enabled = config.enabled();
        this.history = new SshEventHistory(eventLimit);
        this.commandPermits = new Semaphore(commandLimit, true);
        history.add("REGISTERED", "Connection registered");
    }

    public SshConnectionConfig config() {
        return config;
    }

    public Semaphore commandPermits() {
        return commandPermits;
    }

    public ReentrantLock acquisitionLock() { return acquisitionLock; }

    public synchronized boolean isEnabled() { return enabled && !removed; }

    /** Publish and reserve the first lease atomically; no unowned transport. */
    public synchronized boolean publishLeased(long attempt, SshSession newSession) {
        if (!config.onDemand() || !publish(attempt, newSession)) return false;
        activeLeases = 1;
        return true;
    }

    public synchronized SshSession borrowOnDemand() {
        if (!config.onDemand() || !isEnabled() || activeLeases == 0
                || session == null || !session.isAlive()) return null;
        activeLeases++;
        return session;
    }

    /** The returned transport must be closed outside this monitor. */
    public synchronized SshSession releaseOnDemand(SshSession expected) {
        if (session != expected || activeLeases == 0) return null;
        if (--activeLeases != 0) return null;
        return detach(false, false);
    }

    public synchronized long beginAttempt() {
        if (removed || !enabled || connecting || session != null) {
            return -1;
        }
        connecting = true;
        nextRetryAt = null;
        history.add("CONNECTING", "Connection attempt started");
        return ++attemptSequence;
    }

    public synchronized boolean publish(long attempt, SshSession newSession) {
        if (removed || !enabled || attempt != attemptSequence || !connecting || !newSession.isAlive()) {
            return false;
        }
        session = newSession;
        connecting = false;
        retryAttempts = 0;
        lastError = null;
        lastErrorAt = null;
        nextRetryAt = null;
        connectedAt = Instant.now();
        history.add("CONNECTED", "SSH connection established");
        return true;
    }

    public synchronized void fail(long attempt, String error, Instant retryAt) {
        if (attempt != attemptSequence || removed) {
            return;
        }
        connecting = false;
        if (retryAttempts < Integer.MAX_VALUE) {
            retryAttempts++;
        }
        lastError = error;
        lastErrorAt = Instant.now();
        nextRetryAt = retryAt;
        history.add("CONNECTION_FAILED", error);
    }

    public synchronized SshSession detach(boolean disable, boolean remove) {
        if (disable) {
            enabled = false;
        }
        if (remove) {
            removed = true;
        }
        attemptSequence++;
        connecting = false;
        nextRetryAt = null;
        SshSession previous = session;
        session = null;
        activeLeases = 0;
        lastDisconnectedAt = Instant.now();
        history.add(remove ? "REMOVED" : "DISCONNECTED", remove ? "Connection removed" : "Connection detached");
        return previous;
    }

    public synchronized void enable() {
        if (removed) {
            throw new IllegalStateException("Connection has been removed");
        }
        enabled = true;
        retryAttempts = 0;
        nextRetryAt = null;
    }

    public synchronized boolean retryEligible(Instant now) {
        return !config.onDemand() && enabled
                && !removed
                && !connecting
                && session == null
                && config.retry().canRetry(retryAttempts)
                && (nextRetryAt == null || !now.isBefore(nextRetryAt));
    }

    public synchronized SshSession currentSession() {
        return session;
    }

    public synchronized SshSession requireSession() {
        if (removed || !enabled || session == null || !session.isAlive()) {
            throw new VmUnavailableException("SSH connection unavailable: " + config.vmId());
        }
        return session;
    }

    public synchronized SshSession detachIfCurrent(SshSession expected) {
        if (session != expected) {
            return null;
        }
        return detach(false, false);
    }

    public synchronized int retryAttempts() {
        return retryAttempts;
    }

    public List<SshEventDto> events() {
        return history.snapshot();
    }

    public synchronized SshConnectionSnapshot snapshot() {
        boolean alive = session != null && session.isAlive();
        SshConnectionStatus status =
                !enabled
                        ? SshConnectionStatus.DISABLED
                        : alive ? SshConnectionStatus.CONNECTED : SshConnectionStatus.DISCONNECTED;
        return new SshConnectionSnapshot(
                config,
                status,
                connecting,
                alive && session.persistentShell().isOpen(),
                retryAttempts,
                lastError,
                lastErrorAt,
                connectedAt,
                lastDisconnectedAt,
                nextRetryAt);
    }
}
