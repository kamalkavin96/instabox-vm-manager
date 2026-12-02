package com.kamalkavin96.backend.ssh.core;

import com.kamalkavin96.backend.ssh.dto.SshConnectionDetailsDto;
import com.kamalkavin96.backend.ssh.dto.SshConnectionStatusDto;
import com.kamalkavin96.backend.ssh.dto.SshEventDto;
import com.kamalkavin96.backend.ssh.dto.SshConnectionDto;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import lombok.Getter;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Thread-safe state of one VM. All state lives behind this object's monitor and no network I/O happens under it.
 * The reported status is derived (enabled + shell actually alive), so it can never claim CONNECTED for a dead session.
 * Every connect attempt gets an id; results from a superseded attempt are ignored.
 */
public class ManagedSshConnection {

    private static final int MAX_EVENTS = 50;

    @Getter
    private final SshConnectionDto config;
    private final Deque<SshEventDto> events = new ArrayDeque<>();
    private VmShell shell;
    private boolean enabled;
    private boolean removed;
    private boolean connecting;
    private long attemptSeq;
    private int retryAttempts;
    private String lastError;
    private Instant lastErrorAt;
    private Instant connectedAt;
    private Instant lastDisconnectedAt;
    private Instant nextRetryAt;

    public ManagedSshConnection(SshConnectionDto config) {
        this.config = config;
        this.enabled = config.isEnabled();
    }

    // ---------- queries ----------

    public synchronized boolean isConnected() {
        return isLive();
    }

    public synchronized Optional<VmShell> liveShell() {
        return isLive() ? Optional.of(shell) : Optional.empty();
    }

    public synchronized boolean shouldReconnect() {
        if (!enabled || removed || connecting || !config.isAutoReconnect() || isLive()) {
            return false;
        }
        int max = config.getMaxRetryAttempts();
        if (max >= 0 && retryAttempts > max) {
            return false;
        }
        return nextRetryAt == null || !Instant.now().isBefore(nextRetryAt);
    }

    public synchronized List<SshEventDto> getEvents() {
        return new ArrayList<>(events);
    }

    // ---------- connect lifecycle ----------

    /** Returns a new attempt id, or -1 when a connect is not allowed or not needed. */
    public synchronized long beginConnect(boolean force) {
        if (!enabled || removed || (!force && (connecting || isLive()))) {
            return -1;
        }
        connecting = true;
        return ++attemptSeq;
    }

    public synchronized boolean publishConnected(long attempt, VmShell ready) {
        if (attempt != attemptSeq || !enabled || removed) {
            return false;
        }
        shell = ready;
        connecting = false;
        connectedAt = Instant.now();
        retryAttempts = 0;
        lastError = null;
        lastErrorAt = null;
        nextRetryAt = null;
        addEvent("CONNECTED", "SSH session ready");
        return true;
    }

    public synchronized void recordFailure(long attempt, Throwable error) {
        if (attempt != attemptSeq) {
            return;
        }
        connecting = false;
        retryAttempts++;
        long delay = retryDelay(retryAttempts);
        Instant now = Instant.now();
        lastError = SshErrors.describe(error);
        lastErrorAt = now;
        lastDisconnectedAt = now;
        nextRetryAt = now.plusMillis(delay);
        addEvent("CONNECT_FAILED", "%s (attempt %d, next retry in %d ms)".formatted(lastError, retryAttempts, delay));
    }

    public synchronized void finishConnect(long attempt) {
        if (attempt == attemptSeq) {
            connecting = false;
        }
    }

    // ---------- losing / stopping the session; each returns the shell to close (outside the lock) ----------

    public synchronized VmShell detachByAttempt(long attempt, String reason) {
        return attempt == attemptSeq && shell != null ? detach("TRANSPORT_LOST", reason) : null;
    }

    public synchronized VmShell detachByShell(VmShell expected, String reason) {
        return shell != null && shell == expected ? detach("SESSION_LOST", reason) : null;
    }

    public synchronized VmShell detachIfDead(String reason) {
        return shell != null && !shell.isAlive() ? detach("SESSION_LOST", reason) : null;
    }

    public synchronized VmShell disable() {
        enabled = false;
        return stop("DISABLED", "Disconnected manually");
    }

    public synchronized VmShell prepareReconnect() {
        enabled = true;
        retryAttempts = 0;
        VmShell old = stop("RECONNECT_REQUESTED", "Manual connect/reconnect requested");
        return old;
    }

    public synchronized VmShell markRemoved() {
        removed = true;
        enabled = false;
        return stop("REMOVED", "VM removed");
    }

    public synchronized void recordEvent(String type, String message) {
        addEvent(type, message);
    }

    // ---------- views ----------

    public synchronized SshConnectionStatusDto toStatusDto() {
        boolean live = isLive();
        SshConnectionStatus status = !enabled ? SshConnectionStatus.DISABLED : live ? SshConnectionStatus.CONNECTED : SshConnectionStatus.DISCONNECTED;
        return SshConnectionStatusDto.builder()
                .vmId(config.getVmId())
                .vmName(config.getVmName())
                .host(config.getHost())
                .port(config.getPort())
                .username(mask(config.getUsername()))
                .provider(config.getProvider())
                .environment(config.getEnvironment())
                .status(status)
                .connected(live)
                .connecting(connecting && !live)
                .shellOpen(live && shell.isShellOpen())
                .retryAttempts(retryAttempts)
                .lastError(lastError)
                .lastErrorAt(lastErrorAt)
                .connectedAt(live ? connectedAt : null)
                .lastDisconnectedAt(lastDisconnectedAt)
                .nextRetryAt(nextRetryAt)
                .build();
    }

    public SshConnectionDetailsDto toDetailsDto() {
        var settings = SshConnectionDetailsDto.Settings.builder()
                .authType(config.getAuthType())
                .hostKeyVerification(config.getHostKeyVerification())
                .connectTimeoutMs(config.getConnectTimeoutMs())
                .socketTimeoutMs(config.getSocketTimeoutMs())
                .commandTimeoutMs(config.getCommandTimeoutMs())
                .keepAliveIntervalSeconds(config.getKeepAliveIntervalSeconds())
                .autoReconnect(config.isAutoReconnect())
                .maxRetryAttempts(config.getMaxRetryAttempts())
                .initialRetryDelayMs(config.getInitialRetryDelayMs())
                .maxRetryDelayMs(config.getMaxRetryDelayMs())
                .persistentShell(config.isPersistentShell())
                .terminalType(config.getTerminalType())
                .terminalColumns(config.getTerminalColumns())
                .terminalRows(config.getTerminalRows())
                .maxOutputBytes(config.getMaxOutputBytes())
                .build();
        return SshConnectionDetailsDto.builder()
                .status(toStatusDto())
                .description(config.getDescription())
                .region(config.getRegion())
                .operatingSystem(config.getOperatingSystem())
                .privateIp(config.getPrivateIp())
                .publicIp(config.getPublicIp())
                .tags(config.getTags())
                .metadata(config.getMetadata())
                .settings(settings)
                .build();
    }

    // ---------- internals (call with the monitor held) ----------

    private boolean isLive() {
        return enabled && !removed && shell != null && shell.isAlive();
    }

    private VmShell detach(String type, String reason) {
        VmShell old = shell;
        shell = null;
        Instant now = Instant.now();
        retryAttempts = 0;
        lastError = reason;
        lastErrorAt = now;
        lastDisconnectedAt = now;
        nextRetryAt = now.plusMillis(config.getInitialRetryDelayMs());
        addEvent(type, reason);
        return old;
    }

    /** Invalidates in-flight attempts and detaches the current shell. */
    private VmShell stop(String type, String message) {
        connecting = false;
        attemptSeq++;
        VmShell old = shell;
        shell = null;
        nextRetryAt = null;
        if (old != null) {
            lastDisconnectedAt = Instant.now();
        }
        addEvent(type, message);
        return old;
    }

    private void addEvent(String type, String message) {
        events.addFirst(new SshEventDto(Instant.now(), type, message));
        while (events.size() > MAX_EVENTS) {
            events.removeLast();
        }
    }

    /** Exponential backoff capped at maxRetryDelayMs, plus up to 20% jitter. */
    private long retryDelay(int attempt) {
        long max = config.getMaxRetryDelayMs();
        long delay = Math.min(config.getInitialRetryDelayMs(), max);
        for (int i = 1; i < attempt && delay < max; i++) {
            delay = Math.min(delay * 2, max);
        }
        return Math.min(max, delay + ThreadLocalRandom.current().nextLong(delay / 5 + 1));
    }

    /** For some providers the username is effectively a credential, so it is never returned in full. */
    private static String mask(String username) {
        return username == null || username.length() <= 4 ? "****" : username.substring(0, 4) + "****";
    }
}
