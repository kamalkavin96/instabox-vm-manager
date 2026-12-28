package com.kamalkavin96.backend.instabox.docker.workspace;

import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.connection.channel.direct.Session;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;

/** Dedicated bounded binary channels; no binary data is passed through the text SSH executor. */
@Component
@RequiredArgsConstructor
public class DockerWorkspaceSshClient {
    private final SshSessionManager ssh;
    private final Semaphore capacity = new Semaphore(8, true);
    private final ExecutorService workers = Executors.newVirtualThreadPerTaskExecutor();

    public record Result(byte[] output, String error, Integer exitCode, boolean truncated) {}
    private record Capture(byte[] data, boolean truncated) {}

    public Result execute(String machine, String command, byte[] input, int maxOutput, int seconds) {
        if (!capacity.tryAcquire()) throw error(HttpStatus.TOO_MANY_REQUESTS, "Docker workspace busy. Retry shortly.");
        Semaphore permit = null;
        boolean acquired = false;
        Future<Capture> output = null, stderr = null;
        Future<?> writer = null;
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(seconds);
        try {
            var connection = ssh.requireInstabox(machine);
            permit = connection.commandPermits();
            acquired = permit.tryAcquire(2, TimeUnit.SECONDS);
            if (!acquired) throw error(HttpStatus.TOO_MANY_REQUESTS, "VM SSH channels busy; retry shortly.");
            try (var lease = ssh.acquireInstabox(connection);
                 Session session = lease.session().openChannel()) {
                Session.Command remote = session.exec(command);
                output = workers.submit(() -> capture(remote.getInputStream(), maxOutput));
                stderr = workers.submit(() -> capture(remote.getErrorStream(), 8192));
                writer = workers.submit(() -> {
                    // EOF is required by docker exec -i and the atomic upload helpers.
                    try (var out = remote.getOutputStream()) {
                        if (input != null) { out.write(input); out.flush(); }
                    }
                    return null;
                });
                remote.join(remaining(deadline), TimeUnit.NANOSECONDS);
                if (remote.isOpen()) throw new TimeoutException();
                var out = output.get(remaining(deadline), TimeUnit.NANOSECONDS);
                var err = stderr.get(remaining(deadline), TimeUnit.NANOSECONDS);
                // On a rejected operation, stderr/exit code are more informative than a broken stdin pipe.
                try { writer.get(remaining(deadline), TimeUnit.NANOSECONDS); }
                catch (ExecutionException ex) { if (Integer.valueOf(0).equals(remote.getExitStatus())) throw ex; }
                return new Result(out.data(), new String(err.data(), StandardCharsets.UTF_8), remote.getExitStatus(), out.truncated());
            }
        } catch (VmUnavailableException e) {
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "Instabox SSH connection unavailable.");
        } catch (VmBusyException e) {
            throw error(HttpStatus.TOO_MANY_REQUESTS, "Instabox SSH busy.");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "Docker workspace operation interrupted.");
        } catch (TimeoutException e) {
            throw error(HttpStatus.GATEWAY_TIMEOUT, "Docker workspace timed out. Refresh before retrying a write.");
        } catch (Exception e) {
            throw error(HttpStatus.BAD_GATEWAY, "Docker workspace SSH operation failed. Check VM and Docker connectivity.");
        } finally {
            if (writer != null) writer.cancel(true);
            if (output != null) output.cancel(true);
            if (stderr != null) stderr.cancel(true);
            if (acquired) permit.release();
            capacity.release();
        }
    }

    private static long remaining(long deadline) throws TimeoutException {
        long left = deadline - System.nanoTime();
        if (left <= 0) throw new TimeoutException();
        return left;
    }
    private static Capture capture(InputStream input, int max) throws Exception {
        try (var out = new ByteArrayOutputStream(Math.min(max, 8192))) {
            byte[] buffer = new byte[8192];
            int read;
            boolean truncated = false;
            while ((read = input.read(buffer)) != -1) {
                int keep = Math.min(read, max - out.size());
                if (keep > 0) out.write(buffer, 0, keep);
                if (keep < read) truncated = true;
            }
            return new Capture(out.toByteArray(), truncated);
        }
    }

    public static String quote(String value) { return "'" + value.replace("'", "'\"'\"'") + "'"; }
    private static ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
    @PreDestroy public void shutdown() { workers.shutdownNow(); }
}
