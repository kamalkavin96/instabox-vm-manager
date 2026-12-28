package com.kamalkavin96.backend.instabox.docker.client;

import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class DockerUnixSocketClient {
    private static final String DOCKER_SOCKET = "/var/run/docker.sock";
    private static final String STATUS_MARKER = "\n__CLOUD_MANAGER_DOCKER_HTTP__:";
    private static final Set<String> ALLOWED_METHODS = Set.of("GET", "POST", "DELETE");
    private final SshSessionManager ssh;
    private final ObjectMapper mapper;

    public JsonNode get(String machineId, String path) {
        String response = execute(machineId, "GET", path);
        try {
            return mapper.readTree(response);
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Docker JSON response");
        }
    }

    public void post(String machineId, String path) {
        execute(machineId, "POST", path);
    }

    public void delete(String machineId, String path) {
        execute(machineId, "DELETE", path);
    }

    public String execute(String machineId, String method, String path) {
        return execute(machineId, method, path, null, 40);
    }

    /** Only internal, allowlisted Docker service code calls this method. */
    public String execute(String machineId, String method, String path, Object body, int seconds) {
        validateRequest(machineId, method, path);
        if (seconds < 1 || seconds > 240) throw new IllegalArgumentException("Invalid Docker timeout");
        String json = body == null ? null : mapper.writeValueAsString(body);
        if (json != null && json.length() > 16384) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Docker request is too large");
        }
        String command = "sudo -n curl --silent --show-error --globoff"
                + " --connect-timeout 5 --max-time " + seconds
                + " --unix-socket " + shellQuote(DOCKER_SOCKET)
                + " --request " + method
                + (json == null ? "" : " --header 'Content-Type: application/json' --data-binary " + shellQuote(json))
                + " --write-out " + shellQuote(STATUS_MARKER + "%{http_code}")
                + " --url " + shellQuote("http://localhost" + path);
        var result = run(machineId, command, (seconds + 5) * 1000);
        if (result.outputTruncated()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Docker response exceeded output limit; synchronize before retrying a write");
        }
        if (!result.success()) {
            if (Integer.valueOf(28).equals(result.exitCode())) {
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                        "Docker request timed out; synchronize before retrying a write");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to reach Docker socket with sudo -n curl");
        }
        String output = result.stdout() == null ? "" : result.stdout();
        int marker = output.lastIndexOf(STATUS_MARKER);
        if (marker < 0) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Missing Docker HTTP status");
        int status;
        try {
            status = Integer.parseInt(output.substring(marker + STATUS_MARKER.length()).trim());
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Docker HTTP status");
        }
        String payload = output.substring(0, marker);
        // Docker lifecycle calls can return 304 when already in the requested state.
        if ((status >= 200 && status < 300) || status == 304) return payload;
        if (status == 400 || status == 403 || status == 404 || status == 409 || status == 429) {
            throw new ResponseStatusException(HttpStatusCode.valueOf(status), message(payload, status));
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, message(payload, status));
    }

    /** Docker CLI demultiplexes Docker's binary stdout/stderr log framing. */
    public String logs(String machineId, String id) {
        if (id == null || !id.matches("[a-f0-9]{64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Full container ID is required");
        }
        var result = run(machineId, "sudo -n docker --host unix:///var/run/docker.sock logs --tail 200 --timestamps -- " + shellQuote(id), 45000);
        if (!result.success()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Docker logs unavailable (check CLI and logging driver)");
        }
        String out = (result.stdout() == null ? "" : result.stdout())
                + (result.stderr() == null || result.stderr().isBlank() ? "" : "\n[stderr]\n" + result.stderr());
        int limit = 200000;
        if (out.length() > limit || result.outputTruncated()) {
            return out.substring(0, Math.min(limit, out.length())) + "\n[Output truncated]";
        }
        return out;
    }

    private SshCommandResult run(String machineId, String command, int timeout) {
        try {
            var result = ssh.executeInstabox(machineId, SshCommandRequest.builder()
                    .command(command).timeoutMs(timeout).persistent(false).build());
            if (result.timedOut()) {
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                        "Docker request timed out; synchronize before retrying a write");
            }
            return result;
        } catch (VmUnavailableException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Instabox SSH connection unavailable");
        } catch (VmBusyException exception) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Instabox SSH busy");
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Docker SSH execution failed");
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Docker SSH request exceeds configured execution limits");
        }
    }

    private String message(String payload, int status) {
        try {
            var node = mapper.readTree(payload);
            String msg = node.path("message").asText("");
            if (!msg.isBlank()) return msg.substring(0, Math.min(500, msg.length()));
        } catch (Exception ignored) {}
        return "Docker Engine returned HTTP " + status;
    }

    private void validateRequest(String machineId, String method, String path) {
        if (machineId == null || machineId.isBlank() || !ALLOWED_METHODS.contains(method)
                || path == null || !path.startsWith("/") || path.startsWith("//")
                || path.indexOf('\r') >= 0 || path.indexOf('\n') >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Docker API request");
        }
    }

    private String shellQuote(String value) {
        return "'" + value.replace("'", "'\"'\"'") + "'";
    }
}
