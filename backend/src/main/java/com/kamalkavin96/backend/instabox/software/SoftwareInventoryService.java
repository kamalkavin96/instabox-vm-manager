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
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
public class SoftwareInventoryService {
    // Fixed read-only commands. Nothing from the HTTP request is interpolated.
    static final String MANUAL = "LC_ALL=C apt-mark showmanual";
    // Structured equivalent to apt list --installed; includes Debian Section.
    static final String INSTALLED = "LC_ALL=C dpkg-query -W -f='${db:Status-Abbrev}\\t${binary:Package}\\t${Version}\\t${Architecture}\\t${Section}\\n'";
    // Equivalent directory scope to ls -la /usr/local/bin /opt, without dot
    // pseudo-entries or following symlinks. No recursive file traversal.
    static final String LOCAL = "export LC_ALL=C; for dir in /usr/local/bin /opt; do "
            + "if [ -d \"$dir\" ]; then find \"$dir\" -mindepth 1 -maxdepth 1 "
            + "-printf '%p\\0%y\\0%M\\0%u\\0%g\\0%s\\0' || exit $?; fi; done";
    static final String SERVICES = "LC_ALL=C SYSTEMD_COLORS=0 systemctl list-unit-files --type=service --no-legend --no-pager";

    static final String RUNTIME = "LC_ALL=C SYSTEMD_COLORS=0 systemctl list-units --all --type=service --plain --no-legend --no-pager";

    private final SshSessionManager ssh;

    public SoftwareInventoryService(SshSessionManager ssh) {
        this.ssh = ssh;
    }

    public SoftwareInventoryResponse inventory(String machineId, String category) {
        var warnings = new ArrayList<String>();
        List<SoftwareInventoryResponse.Entry> entries;
        boolean truncated;
        switch (category) {
            case "manual" -> {
                var manual = execute(machineId, MANUAL, "APT manual packages");
                List<SoftwareInventoryResponse.Entry> metadata = List.of();
                truncated = manual.outputTruncated();
                try {
                    var installed = execute(machineId, INSTALLED, "APT installed packages");
                    metadata = SoftwareInventoryParser.installed(installed.stdout(), installed.outputTruncated());
                    truncated |= installed.outputTruncated();
                } catch (ResponseStatusException e) {
                    // Keep the apt-mark list even if optional metadata is unavailable.
                    warnings.add("Package details could not be retrieved. Names shown are from apt-mark.");
                }
                entries = SoftwareInventoryParser.manual(manual.stdout(), manual.outputTruncated(), metadata);
            }
            case "installed" -> {
                var result = execute(machineId, INSTALLED, "APT installed packages");
                truncated = result.outputTruncated();
                entries = SoftwareInventoryParser.installed(result.stdout(), truncated);
            }
            case "local" -> {
                var result = execute(machineId, LOCAL, "Local software directories");
                truncated = result.outputTruncated();
                entries = SoftwareInventoryParser.local(result.stdout());
            }
            case "services" -> {
                var result = execute(machineId, SERVICES, "Systemd service unit files");
                truncated = result.outputTruncated();
                entries = SoftwareInventoryParser.services(result.stdout(), truncated);
                try {
                    var runtime = execute(machineId, RUNTIME, "Systemd runtime states");
                    entries = SoftwareInventoryParser.withRuntimeStates(entries, runtime.stdout(), runtime.outputTruncated());
                    truncated |= runtime.outputTruncated();
                } catch (ResponseStatusException e) {
                    warnings.add("Runtime states could not be read. Unit-file state is still available.");
                }
            }
            default -> throw error(HttpStatus.BAD_REQUEST, "Unknown software inventory category.");
        }
        if (truncated) warnings.add("SSH output was truncated. This list may be incomplete.");
        return new SoftwareInventoryResponse(category, Instant.now(), entries, truncated, List.copyOf(warnings));
    }

    private SshCommandResult execute(String machineId, String command, String description) {
        try {
            // Existing Instabox-only resolver, on-demand SSH lease, global and
            // per-VM concurrency limits, SSH output limits, host-key policy.
            // Use the configured command timeout rather than overriding policy.
            var result = ssh.executeInstabox(machineId, SshCommandRequest.builder()
                    .command(command).persistent(false).build());
            if (result.timedOut()) throw error(HttpStatus.GATEWAY_TIMEOUT, description + " timed out.");
            if (Integer.valueOf(127).equals(result.exitCode())) {
                throw error(HttpStatus.UNPROCESSABLE_ENTITY, description + " is not available on this VM.");
            }
            if (!result.success() || !Integer.valueOf(0).equals(result.exitCode())) {
                throw error(HttpStatus.BAD_GATEWAY, description + " could not be read. Check the VM OS and SSH permissions.");
            }
            return result;
        } catch (VmBusyException e) {
            throw error(HttpStatus.TOO_MANY_REQUESTS, "VM SSH is busy. Retry shortly.");
        } catch (VmUnavailableException e) {
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "Instabox SSH is unavailable. Check VM and SSH configuration.");
        } catch (IOException e) {
            throw error(HttpStatus.BAD_GATEWAY, "Unable to read software inventory over SSH.");
        }
    }

    private static ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
