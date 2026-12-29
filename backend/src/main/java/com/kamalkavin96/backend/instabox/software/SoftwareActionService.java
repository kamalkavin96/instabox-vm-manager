package com.kamalkavin96.backend.instabox.software;

import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.concurrent.Semaphore;

@Service
public class SoftwareActionService {
    public record Request(String action, String target, String newName, boolean preview,
                          boolean confirmed, String confirmation, String planToken) {}
    public record Result(boolean success, String message, String output, Integer exitCode,
                         boolean truncated, boolean timedOut, boolean preview, String planToken) {}

    private static final int DISPLAY_LIMIT = 120_000;
    private final SshSessionManager ssh;
    private final Semaphore[] locks = new Semaphore[64];

    public SoftwareActionService(SshSessionManager ssh) {
        this.ssh = ssh;
        for (int i = 0; i < locks.length; i++) locks[i] = new Semaphore(1);
    }

    public Result execute(String machineId, String category, Request request) {
        if (request == null) throw error(HttpStatus.BAD_REQUEST, "Action is required.");
        final SoftwareActionCommands.Plan plan;
        try { plan = SoftwareActionCommands.plan(category, request.action(), request.target(), request.newName()); }
        catch (IllegalArgumentException e) { throw error(HttpStatus.BAD_REQUEST, e.getMessage()); }
        if (request.preview() && plan.simulation() == null)
            throw error(HttpStatus.BAD_REQUEST, "This action has no package simulation.");
        if (plan.mutating() && !request.preview()) {
            if (!request.confirmed()) throw error(HttpStatus.BAD_REQUEST, "Confirm the operation first.");
            if (plan.typedConfirmation() && !request.target().equals(request.confirmation()))
                throw error(HttpStatus.BAD_REQUEST, "Type the exact target to confirm this operation.");
        }
        var lock = locks[Math.floorMod(machineId.hashCode(), locks.length)];
        if (!lock.tryAcquire()) throw error(HttpStatus.TOO_MANY_REQUESTS, "Another software operation is in progress. Retry shortly.");
        try {
            if (plan.installedCheck() != null) {
                var check = run(machineId, plan.installedCheck());
                var states = check.stdout() == null ? new String[0] : check.stdout().strip().split("\\R");
                if (!check.success() || check.outputTruncated() || states.length != 1
                        || states[0].length() < 2 || states[0].charAt(1) != 'i')
                    throw error(HttpStatus.CONFLICT, "The package is not uniquely installed, or could not be verified. Refresh inventory.");
            }
            if (plan.simulation() != null) {
                // Re-run the same simulation immediately before an actual mutation.
                // Its output must match the exact plan the user reviewed.
                var simulation = run(machineId, plan.simulation());
                String combined = combined(simulation);
                if (!simulation.success() || simulation.outputTruncated() || combined.length() > DISPLAY_LIMIT) {
                    return result(simulation, true, null, "APT preview failed or is incomplete. No changes were applied.", false);
                }
                String token = hash(machineId + "\n" + category + "\n" + request.action() + "\n"
                        + request.target() + "\n" + combined);
                if (request.preview()) return result(simulation, true, token, "Review the APT plan before applying.", true);
                if (!token.equals(request.planToken()))
                    throw error(HttpStatus.CONFLICT, "APT plan changed or was not reviewed. Preview again before applying.");
            }
            var remote = run(machineId, plan.command());
            String message = remote.timedOut()
                    ? "Operation timed out. Its final state is unknown; refresh before trying again."
                    : remote.success() ? (plan.mutating() ? "Operation completed." : "Details retrieved.")
                    : "Operation failed. Review the output and SSH permissions.";
            return result(remote, false, null, message, remote.success());
        } finally { lock.release(); }
    }

    private SshCommandResult run(String machineId, String command) {
        try {
            return ssh.executeInstabox(machineId, SshCommandRequest.builder().command(command).persistent(false).build());
        } catch (VmBusyException e) {
            throw error(HttpStatus.TOO_MANY_REQUESTS, "VM SSH is busy.");
        } catch (VmUnavailableException e) {
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "VM SSH is unavailable. The operation may not have completed.");
        } catch (IOException e) {
            throw error(HttpStatus.BAD_GATEWAY, "SSH interrupted. Refresh to verify the operation outcome before retrying.");
        }
    }

    private static String combined(SshCommandResult r) {
        String stdout = r.stdout() == null ? "" : r.stdout();
        String stderr = r.stderr() == null ? "" : r.stderr();
        return stdout + (stderr.isBlank() ? "" : "\n[stderr]\n" + stderr);
    }

    private static Result result(SshCommandResult r, boolean preview, String token, String message, boolean success) {
        String output = combined(r);
        boolean truncated = r.outputTruncated() || output.length() > DISPLAY_LIMIT;
        if (output.length() > DISPLAY_LIMIT) output = output.substring(0, DISPLAY_LIMIT);
        return new Result(success && !r.timedOut(), message, output, r.exitCode(), truncated,
                r.timedOut(), preview, token);
    }

    private static String hash(String content) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content.getBytes(StandardCharsets.UTF_8))); }
        catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    private static ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
