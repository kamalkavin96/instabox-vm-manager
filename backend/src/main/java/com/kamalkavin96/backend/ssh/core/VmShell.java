package com.kamalkavin96.backend.ssh.core;

import com.kamalkavin96.backend.ssh.dto.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.SshCommandResult;
import com.kamalkavin96.backend.ssh.dto.SshConnectionDto;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.connection.channel.direct.Session;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.locks.ReentrantLock;

/**
 * One authenticated SSH transport plus an optional persistent PTY shell.
 * Independent commands use their own exec channel; persistent commands share one shell (stderr is merged into stdout by the PTY).
 */
public class VmShell implements Closeable {

    private static final long STREAM_GRACE_MS = 5_000;
    /** PTY canonical-mode input lines are limited to ~4096 bytes, so keep the wrapped command well below that. */
    private static final int MAX_SHELL_LINE = 3_500;

    private final SSHClient ssh;
    private final SshConnectionDto config;
    private final AtomicBoolean closed = new AtomicBoolean();
    private final ReentrantLock shellLock = new ReentrantLock();
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
    private final AtomicReference<ShellIo> io = new AtomicReference<>();

    public VmShell(SSHClient ssh, SshConnectionDto config) {
        this.ssh = ssh;
        this.config = config;
    }

    // ---------- public API ----------

    public SshCommandResult execute(SshCommandRequest request) throws IOException {
        ensureAlive();
        if (!request.isPersistent()) {
            return executeIndependent(request);
        }
        requirePersistentEnabled();
        return executePersistent(request);
    }

    /** Runs a no-op command (opening the persistent shell if enabled). A VM is only CONNECTED once this passes. */
    public void verifyReady() throws IOException {
        var probe = SshCommandRequest.builder().command("true").persistent(config.isPersistentShell())
                .timeoutMs(config.getConnectTimeoutMs()).build();
        SshCommandResult result = execute(probe);
        if (!result.success()) {
            String reason = result.stderr() == null || result.stderr().isBlank() ? "exit code " + result.exitCode() : result.stderr();
            throw new IOException("Readiness check failed: " + reason);
        }
    }

    public boolean isAlive() {
        return !closed.get() && ssh.isConnected() && ssh.isAuthenticated();
    }

    public boolean isShellOpen() {
        ShellIo current = io.get();
        return current != null && current.isOpen();
    }

    /** Kills the current shell (also unblocks a hung command) and opens a fresh one. */
    public void restartShell() throws IOException {
        ensureAlive();
        requirePersistentEnabled();
        closeShell();
        try {
            if (!shellLock.tryLock(config.getConnectTimeoutMs(), TimeUnit.MILLISECONDS)) {
                throw new VmBusyException("Persistent shell is still busy");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Shell restart interrupted", e);
        }
        try {
            ensureShell();
        } finally {
            shellLock.unlock();
        }
    }

    /** Closes the shell without blocking; the next persistent command opens a new one. */
    public void closeShell() {
        closeShell(io.get());
    }

    @Override
    public void close() {
        if (!closed.compareAndSet(false, true)) {
            return;
        }
        ShellIo current = io.getAndSet(null);
        // Close the transport first so blocked reads are released.
        closeQuietly(ssh);
        closeQuietly(current);
        executor.shutdownNow();
    }

    // ---------- independent execution ----------

    private SshCommandResult executeIndependent(SshCommandRequest request) throws IOException {
        long start = System.nanoTime();
        try (Session session = ssh.startSession()) {
            Session.Command cmd = session.exec(buildCommand(request));
            Future<CapturedOutput> out = executor.submit(() -> readStream(cmd.getInputStream()));
            Future<CapturedOutput> err = executor.submit(() -> readStream(cmd.getErrorStream()));
            try {
                cmd.join(resolveTimeout(request), TimeUnit.MILLISECONDS);
                if (cmd.isOpen()) {
                    return buildResult(request, "", "Command execution timed out", null, true, false, start);
                }
                CapturedOutput stdout = out.get(STREAM_GRACE_MS, TimeUnit.MILLISECONDS);
                CapturedOutput stderr = err.get(STREAM_GRACE_MS, TimeUnit.MILLISECONDS);
                return buildResult(request, stdout.content(), stderr.content(), cmd.getExitStatus(), false,
                        stdout.truncated() || stderr.truncated(), start);
            } catch (TimeoutException e) {
                throw new IOException("Timed out reading command output", e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("Command execution interrupted", e);
            } catch (ExecutionException e) {
                throw new IOException("Unable to read command output", e.getCause());
            } finally {
                out.cancel(true);
                err.cancel(true);
            }
        }
    }

    // ---------- persistent execution ----------

    private SshCommandResult executePersistent(SshCommandRequest request) throws IOException {
        long start = System.nanoTime();
        int timeout = resolveTimeout(request);
        long deadline = start + TimeUnit.MILLISECONDS.toNanos(timeout);
        WrappedCommand wrapped = wrap(buildCommand(request));
        AtomicReference<ShellIo> used = new AtomicReference<>();
        boolean locked = false;
        Future<ShellOutput> future = null;
        try {
            locked = shellLock.tryLock(timeout, TimeUnit.MILLISECONDS);
            if (!locked) {
                throw new VmBusyException("Persistent shell is busy with another command");
            }
            future = executor.submit(() -> {
                ShellIo shell = ensureShell();
                used.set(shell);
                return sendShellCommand(shell, wrapped);
            });
            ShellOutput out = future.get(Math.max(1, deadline - System.nanoTime()), TimeUnit.NANOSECONDS);
            return buildResult(request, out.output(), "", out.exitCode(), false, out.truncated(), start);
        } catch (TimeoutException e) {
            // Shell state is unknown after a timeout: drop the shell, keep the SSH transport.
            closeShell(used.get());
            return buildResult(request, "", "Command timed out; persistent shell was reset", null, true, false, start);
        } catch (InterruptedException e) {
            closeShell(used.get());
            Thread.currentThread().interrupt();
            throw new IOException("Shell execution interrupted", e);
        } catch (ExecutionException e) {
            closeShell(used.get());
            if (e.getCause() instanceof RuntimeException runtime) {
                throw runtime;
            }
            throw new IOException("Persistent shell execution failed: " + e.getCause().getMessage(), e.getCause());
        } finally {
            if (future != null) {
                future.cancel(true);
            }
            if (locked) {
                shellLock.unlock();
            }
        }
    }

    /** Must be called with shellLock held. */
    private ShellIo ensureShell() throws IOException {
        ShellIo current = io.get();
        if (current != null && current.isOpen()) {
            return current;
        }
        closeShell(current);
        Session session = ssh.startSession();
        ShellIo created = null;
        try {
            // session.allocatePTY(config.getTerminalType(), config.getTerminalColumns(), config.getTerminalRows(), 0, 0, Map.of());
            Session.Shell shell = session.startShell();
            created = new ShellIo(session, shell,
                    new BufferedWriter(new OutputStreamWriter(shell.getOutputStream(), StandardCharsets.UTF_8)),
                    new BufferedReader(new InputStreamReader(shell.getInputStream(), StandardCharsets.UTF_8)));
            io.set(created);
            // No echo, no prompts: keeps command output clean.
            sendShellCommand(created, 
                // wrap("stty -echo; unset PROMPT_COMMAND; PS1=''; PS2=''")
                wrap("stty -echo; bind 'set enable-bracketed-paste off' 2>/dev/null; unset PROMPT_COMMAND; PS1=''; PS2=''; export TERM=dumb")
            );
            return created;
        } catch (IOException | RuntimeException e) {
            if (created != null) {
                io.compareAndSet(created, null);
                created.close();
            }
            closeQuietly(session);
            throw e;
        }
    }

    private ShellOutput sendShellCommand(ShellIo shell, WrappedCommand command) throws IOException {
        shell.writer().write(command.line());
        shell.writer().write('\n');
        shell.writer().flush();
        String prefix = command.marker() + ":";
        int limit = config.getMaxOutputBytes();
        StringBuilder output = new StringBuilder();
        boolean truncated = false;
        String line;
        while ((line = shell.reader().readLine()) != null) {
            if (line.startsWith(prefix)) {
                return new ShellOutput(stripOneTrailingNewline(output), parseExitCode(line.substring(prefix.length())), truncated);
            }
            int room = limit - output.length();
            if (room <= 0) {
                truncated = true;
            } else if (line.length() + 1 > room) {
                output.append(line, 0, Math.min(line.length(), room));
                truncated = true;
            } else {
                output.append(line).append('\n');
            }
        }
        throw new EOFException("SSH shell closed before command completed");
    }

    private WrappedCommand wrap(String command) {
        // The marker is split in two so an echoed command line can never contain the full marker.
        String marker = "__SSH_DONE_" + UUID.randomUUID().toString().replace("-", "") + "__";
        int mid = marker.length() / 2;
        String line = "eval " + shellQuote(command) + "; __ssh_rc=$?; printf '\\n%s%s:%s\\n' "
                + shellQuote(marker.substring(0, mid)) + " " + shellQuote(marker.substring(mid)) + " \"$__ssh_rc\"";
        if (line.length() > MAX_SHELL_LINE) {
            throw new IllegalArgumentException("Command too long for the persistent shell; send it with persistent=false");
        }
        return new WrappedCommand(marker, line);
    }

    private void closeShell(ShellIo target) {
        if (target == null) {
            return;
        }
        io.compareAndSet(target, null);
        Thread.startVirtualThread(target::close);
    }

    // ---------- helpers ----------

    private CapturedOutput readStream(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int max = config.getMaxOutputBytes();
        boolean truncated = false;
        int read;
        // Keep draining after the limit, otherwise the remote process can block on a full window.
        while ((read = in.read(buffer)) != -1) {
            int writable = Math.min(read, Math.max(max - out.size(), 0));
            if (writable > 0) {
                out.write(buffer, 0, writable);
            }
            truncated |= writable < read;
        }
        return new CapturedOutput(out.toString(StandardCharsets.UTF_8), truncated);
    }

    private String buildCommand(SshCommandRequest request) {
        String dir = request.getWorkingDirectory();
        return dir == null || dir.isBlank() ? request.getCommand() : "cd " + shellQuote(dir) + " && " + request.getCommand();
    }

    private static String shellQuote(String value) {
        return "'" + value.replace("'", "'\"'\"'") + "'";
    }

    private int resolveTimeout(SshCommandRequest request) {
        return request.getTimeoutMs() != null ? request.getTimeoutMs() : config.getCommandTimeoutMs();
    }

    private static int parseExitCode(String text) {
        try {
            return Integer.parseInt(text.trim());
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    /** The marker printf adds one newline of its own; drop exactly that one. */
    private static String stripOneTrailingNewline(StringBuilder sb) {
        int len = sb.length();
        return len > 0 && sb.charAt(len - 1) == '\n' ? sb.substring(0, len - 1) : sb.toString();
    }

    private SshCommandResult buildResult(SshCommandRequest request, String stdout, String stderr, Integer exitCode,
                                         boolean timedOut, boolean truncated, long start) {
        return SshCommandResult.builder()
                .vmId(config.getVmId())
                .vmName(config.getVmName())
                .command(request.getCommand())
                .stdout(stdout)
                .stderr(stderr)
                .exitCode(exitCode)
                .success(!timedOut && exitCode != null && exitCode == 0)
                .timedOut(timedOut)
                .outputTruncated(truncated)
                .executionTimeMs(TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start))
                .executedAt(Instant.now())
                .build();
    }

    private void ensureAlive() throws IOException {
        if (!isAlive()) {
            throw new IOException("SSH connection is not active");
        }
    }

    private void requirePersistentEnabled() {
        if (!config.isPersistentShell()) {
            throw new IllegalArgumentException("Persistent shell is disabled for this VM");
        }
    }

    private static void closeQuietly(AutoCloseable resource) {
        if (resource != null) {
            try {
                resource.close();
            } catch (Exception ignored) {
                // best effort
            }
        }
    }

    private record CapturedOutput(String content, boolean truncated) {
    }

    private record ShellOutput(String output, int exitCode, boolean truncated) {
    }

    private record WrappedCommand(String marker, String line) {
    }

    /** Streams of one shell instance, so a late task can never read from a newer shell. */
    private record ShellIo(Session session, Session.Shell shell, BufferedWriter writer, BufferedReader reader) implements Closeable {

        boolean isOpen() {
            return shell.isOpen();
        }

        @Override
        public void close() {
            // Closing the channel releases blocked reads; closing the BufferedReader itself could block on its own lock.
            closeQuietly(shell);
            closeQuietly(session);
        }
    }
}
