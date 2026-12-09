package com.kamalkavin96.backend.instabox.docker.client;

import java.io.IOException;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class DockerUnixSocketClient {

    private static final String DOCKER_SOCKET =
            "/var/run/docker.sock";

    private static final Set<String> ALLOWED_METHODS =
            Set.of("GET", "POST", "DELETE");

    private final SshSessionManager ssh;

    private final ObjectMapper mapper;

    // =========================================================
    // GET
    // =========================================================

    public JsonNode get(String machineId, String path) {

        String response = execute(machineId, "GET", path);

        try {

            return mapper.readTree(response);

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Docker JSON response",
                    exception
            );
        }
    }

    // =========================================================
    // POST
    // =========================================================

    public void post(String machineId, String path) {

        execute(machineId, "POST", path);
    }

    // =========================================================
    // DELETE
    // =========================================================

    public void delete(String machineId, String path) {

        execute(machineId, "DELETE", path);
    }

    // =========================================================
    // EXECUTE DOCKER API
    // =========================================================

    public String execute(
            String machineId,
            String method,
            String path) {

        validateRequest(machineId, method, path);

        var status = ssh.getStatus(machineId);

        if (!status.connected()
                || !"INSTABOX".equalsIgnoreCase(status.provider())) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Instabox SSH connection unavailable"
            );
        }

        String command = buildCommand(method, path);

        try {

            var result = ssh.execute(
                    machineId,
                    SshCommandRequest.builder()
                            .command(command)
                            .timeoutMs(45000)
                            .persistent(false)
                            .build()
            );

            if (result.timedOut()) {

                throw new ResponseStatusException(
                        HttpStatus.GATEWAY_TIMEOUT,
                        "Docker request timed out"
                );
            }

            if (result.outputTruncated()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Docker response exceeded output limit"
                );
            }

            if (!result.success()) {

                log.warn(
                        "Docker request failed: machineId={}, method={}, exitCode={}",
                        machineId,
                        method,
                        result.exitCode()
                );

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Docker API request failed"
                );
            }

            return result.stdout() == null
                    ? ""
                    : result.stdout();

        } catch (IOException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Docker SSH execution failed",
                    exception
            );
        }
    }

    // =========================================================
    // BUILD COMMAND
    // =========================================================

    private String buildCommand(String method, String path) {

        return "sudo -n curl"
                + " --silent"
                + " --show-error"
                + " --fail"
                + " --connect-timeout 5"
                + " --max-time 40"
                + " --unix-socket " + shellQuote(DOCKER_SOCKET)
                + " --request " + method
                + " --url " + shellQuote("http://localhost" + path);
    }

    // =========================================================
    // VALIDATION
    // =========================================================

    private void validateRequest(
            String machineId,
            String method,
            String path) {

        if (machineId == null || machineId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Machine ID is required"
            );
        }

        if (method == null || !ALLOWED_METHODS.contains(method)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported Docker HTTP method"
            );
        }

        if (path == null || !path.startsWith("/")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Docker API path"
            );
        }
    }

    // =========================================================
    // SHELL ARGUMENT ESCAPING
    // =========================================================

    private String shellQuote(String value) {

        return "'" + value.replace("'", "'\"'\"'") + "'";
    }
}