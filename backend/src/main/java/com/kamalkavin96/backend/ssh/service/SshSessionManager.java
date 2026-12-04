package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.config.SshManagerProperties;
import com.kamalkavin96.backend.ssh.core.ManagedSshConnection;
import com.kamalkavin96.backend.ssh.core.SshClientFactory;
import com.kamalkavin96.backend.ssh.core.SshErrors;
import com.kamalkavin96.backend.ssh.core.VmShell;
import com.kamalkavin96.backend.ssh.dto.*;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.common.DisconnectReason;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
@Slf4j
public class SshSessionManager {

    private static final String SHUTTING_DOWN = "SSH manager is shutting down";

    private final SshClientFactory clientFactory;
    private final Map<String, ManagedSshConnection> connections = new ConcurrentHashMap<>();
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
    private final Semaphore connectPermits;
    private final Semaphore commandPermits;
    private final AtomicBoolean shuttingDown = new AtomicBoolean();

    public SshSessionManager(SshClientFactory clientFactory, SshManagerProperties properties) {
        this.clientFactory = clientFactory;
        this.connectPermits = new Semaphore(properties.getMaxConcurrentConnects());
        this.commandPermits = new Semaphore(properties.getMaxConcurrentCommands());
    }

    // ---------- registration ----------

    /** Registers the VM as DISCONNECTED. Nothing is connected yet. */
    public SshConnectionStatusDto register(SshConnectionDto config) {
        ensureRunning();
        validate(config);
        var managed = new ManagedSshConnection(config);
        if (connections.putIfAbsent(config.getVmId(), managed) != null) {
            throw new IllegalArgumentException("VM already registered: " + config.getVmId());
        }
        if (shuttingDown.get()) {
            connections.remove(config.getVmId());
            throw new IllegalStateException(SHUTTING_DOWN);
        }
        log.info("Registered VM: {} [{}]", config.getVmName(), config.getVmId());
        return managed.toStatusDto();
    }

    /** Registers and starts connecting in the background; the returned status is DISCONNECTED/connecting until ready. */
    public SshConnectionStatusDto registerAndConnect(SshConnectionDto config) {
        register(config);
        ManagedSshConnection managed = get(config.getVmId());
        connectAsync(managed);
        return managed.toStatusDto();
    }

    /** Validates everything first so a bad entry cannot leave a half-registered batch. */
    public List<SshConnectionStatusDto> registerAll(List<SshConnectionDto> configs) {
        ensureRunning();
        Set<String> ids = new HashSet<>();
        for (SshConnectionDto config : configs) {
            validate(config);
            if (!ids.add(config.getVmId()) || connections.containsKey(config.getVmId())) {
                throw new IllegalArgumentException("Duplicate VM id: " + config.getVmId());
            }
        }
        return configs.stream().map(this::registerAndConnect).toList();
    }

    public void remove(String vmId) {
        ManagedSshConnection managed = connections.remove(vmId);
        if (managed == null) {
            throw notFound(vmId);
        }
        release(managed.markRemoved());
        log.info("VM removed: {}", vmId);
    }

    // ---------- connection control ----------

    /** Connects if not already connected; blocks until the attempt finishes. */
    public SshConnectionStatusDto connect(String vmId) {
        ManagedSshConnection managed = get(vmId);
        return managed.isConnected() ? managed.toStatusDto() : reconnect(vmId);
    }

    /** Drops the current session and reconnects; blocks until the attempt finishes. */
    public SshConnectionStatusDto reconnect(String vmId) {
        ensureRunning();
        ManagedSshConnection managed = get(vmId);
        release(managed.prepareReconnect());
        long attempt = managed.beginConnect(true);
        if (attempt >= 0) {
            runConnect(managed, attempt);
        }
        return managed.toStatusDto();
    }

    /** Disables the VM: session closed and no automatic reconnects until connect/reconnect is called. */
    public SshConnectionStatusDto disconnect(String vmId) {
        ManagedSshConnection managed = get(vmId);
        release(managed.disable());
        return managed.toStatusDto();
    }

    // ---------- command execution ----------

    public SshCommandResult execute(String vmId, SshCommandRequest request) throws IOException {
        if (!commandPermits.tryAcquire()) {
            throw new VmBusyException("Maximum concurrent command limit reached");
        }
        try {
            ManagedSshConnection managed = get(vmId);
            SshCommandResult result = withShell(vmId, shell -> shell.execute(request));
            if (result.timedOut()) {
                managed.recordEvent("COMMAND_TIMEOUT", "Command timed out: " + abbreviate(request.getCommand()));
            }
            return result;
        } finally {
            commandPermits.release();
        }
    }

    /** Runs on the given VMs (all registered VMs when vmIds is empty). Unavailable VMs get a failed result with the reason. */
    public Map<String, SshCommandResult> executeOnAll(SshCommandRequest request, Collection<String> vmIds) {
        ensureRunning();
        List<ManagedSshConnection> targets = vmIds == null || vmIds.isEmpty()
                ? new ArrayList<>(connections.values())
                : vmIds.stream().distinct().map(this::get).toList();
        Map<String, SshCommandResult> results = new ConcurrentHashMap<>();
        CompletableFuture.allOf(targets.stream()
                .map(m -> CompletableFuture.runAsync(() -> results.put(m.getConfig().getVmId(), executeSafely(m, request)), executor))
                .toArray(CompletableFuture[]::new)).join();
        return new TreeMap<>(results);
    }

    private SshCommandResult executeSafely(ManagedSshConnection managed, SshCommandRequest request) {
        SshConnectionDto config = managed.getConfig();
        try {
            return execute(config.getVmId(), request);
        } catch (Exception e) {
            return SshCommandResult.builder()
                    .vmId(config.getVmId())
                    .vmName(config.getVmName())
                    .command(request.getCommand())
                    .success(false)
                    .stderr(e instanceof VmUnavailableException || e instanceof VmBusyException ? e.getMessage() : SshErrors.describe(e))
                    .executedAt(Instant.now())
                    .build();
        }
    }

    // ---------- shell management ----------

    public ShellStatusDto getShellStatus(String vmId) {
        ManagedSshConnection managed = get(vmId);
        SshConnectionDto config = managed.getConfig();
        boolean open = managed.liveShell().map(VmShell::isShellOpen).orElse(false);
        return new ShellStatusDto(vmId, config.isPersistentShell(), open, config.getTerminalType(), config.getTerminalColumns(), config.getTerminalRows());
    }

    public ShellStatusDto restartShell(String vmId) throws IOException {
        withShell(vmId, shell -> {
            shell.restartShell();
            return null;
        });
        get(vmId).recordEvent("SHELL_RESTARTED", "Persistent shell restarted");
        return getShellStatus(vmId);
    }

    public ShellStatusDto closeShell(String vmId) throws IOException {
        withShell(vmId, shell -> {
            shell.closeShell();
            return null;
        });
        get(vmId).recordEvent("SHELL_CLOSED", "Persistent shell closed");
        return getShellStatus(vmId);
    }

    // ---------- status ----------

    public SshConnectionStatusDto getStatus(String vmId) {
        return get(vmId).toStatusDto();
    }

    public SshConnectionDetailsDto getDetails(String vmId) {
        return get(vmId).toDetailsDto();
    }

    public List<SshEventDto> getEvents(String vmId) {
        return get(vmId).getEvents();
    }

    public List<SshConnectionStatusDto> getAllStatuses(SshConnectionStatus filter) {
        return connections.values().stream()
                .map(ManagedSshConnection::toStatusDto)
                .filter(s -> filter == null || s.status() == filter)
                .sorted(Comparator.comparing(SshConnectionStatusDto::vmName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .toList();
    }

    public SshSummaryDto getSummary() {
        long connected = 0, connecting = 0, disconnected = 0, disabled = 0;
        List<SshConnectionStatusDto> all = getAllStatuses(null);
        for (SshConnectionStatusDto s : all) {
            switch (s.status()) {
                case CONNECTED -> connected++;
                case DISABLED -> disabled++;
                case DISCONNECTED -> {
                    if (s.connecting()) {
                        connecting++;
                    } else {
                        disconnected++;
                    }
                }
            }
        }
        return new SshSummaryDto(all.size(), connected, connecting, disconnected, disabled);
    }

    // ---------- background reconciliation ----------

    /** Safety net on top of the transport listener: detaches dead sessions and retries VMs that are due. */
    // @Scheduled(
    //     fixedDelayString = "${ssh.retry.scan-interval-ms:5000}", 
    //     initialDelayString = "${ssh.retry.scan-interval-ms:5000}"
    // )
    public void reconcile() {
        if (shuttingDown.get()) {
            return;
        }
        for (ManagedSshConnection managed : connections.values()) {
            release(managed.detachIfDead("SSH transport disconnected"));
            if (managed.shouldReconnect()) {
                connectAsync(managed);
            }
        }
    }

    // ---------- connect internals ----------

    private void connectAsync(ManagedSshConnection managed) {
        long attempt = begin(managed);
        if (attempt < 0) {
            return;
        }
        try {
            executor.execute(() -> runConnect(managed, attempt));
        } catch (RejectedExecutionException e) {
            managed.finishConnect(attempt);
        }
    }

    private long begin(ManagedSshConnection managed) {
        if (shuttingDown.get()) {
            return -1;
        }
        release(managed.detachIfDead("SSH transport disconnected"));
        return managed.beginConnect(false);
    }

    /** CONNECTED is published only after auth succeeded AND the shell answered a probe command. */
    private boolean runConnect(ManagedSshConnection managed, long attempt) {
        SshConnectionDto config = managed.getConfig();
        VmShell shell = null;
        boolean permit = false;
        try {
            connectPermits.acquire();
            permit = true;
            SSHClient ssh = clientFactory.createClient(config, (reason, message) -> onTransportLost(managed, attempt, reason, message));
            shell = new VmShell(ssh, config);
            shell.verifyReady();
            if (shuttingDown.get() || !managed.publishConnected(attempt, shell)) {
                return false;
            }
            shell = null;
            log.info("SSH connected and ready: {} [{}]", config.getVmName(), config.getVmId());
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (IOException | RuntimeException e) {
            managed.recordFailure(attempt, e);
            log.warn("SSH connection failed: VM={}, error={}", config.getVmId(), SshErrors.describe(e));
            return false;
        } finally {
            if (shell != null) {
                shell.close();
            }
            if (permit) {
                connectPermits.release();
            }
            managed.finishConnect(attempt);
        }
    }

    /** Called by sshj the instant the transport dies; flips the VM to DISCONNECTED immediately. */
    private void onTransportLost(ManagedSshConnection managed, long attempt, DisconnectReason reason, String message) {
        String detail = "Transport lost (" + reason + ")" + (message == null || message.isBlank() ? "" : ": " + message);
        VmShell lost = managed.detachByAttempt(attempt, detail);
        if (lost != null) {
            log.warn("SSH transport lost: VM={}, {}", managed.getConfig().getVmId(), detail);
            release(lost);
        }
    }

    // ---------- helpers ----------

    @FunctionalInterface
    private interface ShellCall<T> {
        T apply(VmShell shell) throws IOException;
    }

    private <T> T withShell(String vmId, ShellCall<T> call) throws IOException {
        ensureRunning();
        ManagedSshConnection managed = get(vmId);
        VmShell shell = managed.liveShell().orElseThrow(() -> new VmUnavailableException(managed.toStatusDto()));
        try {
            return call.apply(shell);
        } catch (IOException e) {
            String reason = SshErrors.describe(e);
            if (shell.isAlive()) {
                managed.recordEvent("COMMAND_ERROR", reason);
            } else {
                release(managed.detachByShell(shell, reason));
            }
            throw e;
        }
    }

    /** Closes a shell without blocking the caller. */
    private void release(VmShell shell) {
        if (shell != null) {
            Thread.startVirtualThread(shell::close);
        }
    }

    private ManagedSshConnection get(String vmId) {
        ManagedSshConnection managed = connections.get(vmId);
        if (managed == null) {
            throw notFound(vmId);
        }
        return managed;
    }

    private static NoSuchElementException notFound(String vmId) {
        return new NoSuchElementException("VM not found: " + vmId);
    }

    private void validate(SshConnectionDto config) {
        Objects.requireNonNull(config, "SSH configuration required");
        if (isBlank(config.getVmId())) {
            config.setVmId(UUID.randomUUID().toString());
        }
        if (isBlank(config.getVmName())) {
            throw new IllegalArgumentException("VM name is required");
        }
        if (isBlank(config.getHost())) {
            throw new IllegalArgumentException("SSH host is required");
        }
        if (isBlank(config.getUsername())) {
            throw new IllegalArgumentException("SSH username is required");
        }
        if (config.getPort() < 1 || config.getPort() > 65535) {
            throw new IllegalArgumentException("Invalid SSH port");
        }
        if (config.getAuthType() == null || config.getHostKeyVerification() == null) {
            throw new IllegalArgumentException("authType and hostKeyVerification are required");
        }
        if (config.getInitialRetryDelayMs() > config.getMaxRetryDelayMs()) {
            throw new IllegalArgumentException("Initial retry delay cannot exceed maximum retry delay");
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String abbreviate(String text) {
        return text.length() > 80 ? text.substring(0, 80) + "..." : text;
    }

    private void ensureRunning() {
        if (shuttingDown.get()) {
            throw new IllegalStateException(SHUTTING_DOWN);
        }
    }

    @PreDestroy
    public void shutdown() {
        if (!shuttingDown.compareAndSet(false, true)) {
            return;
        }
        connections.values().forEach(m -> {
            VmShell shell = m.markRemoved();
            if (shell != null) {
                shell.close();
            }
        });
        connections.clear();
        executor.shutdownNow();
        log.info("All SSH connections closed");
    }
}
