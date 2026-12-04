package com.kamalkavin96.backend.service.docker;

import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.connection.channel.direct.Session;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Objects;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class DockerUnixSocketService {

    private static final String LIST_CONTAINERS =
            "sudo -n curl -fsS --max-time 20 "
                    + "--unix-socket /var/run/docker.sock "
                    + "--get 'http://localhost/containers/json' "
                    + "--data-urlencode 'all=1'";

    private final ObjectMapper objectMapper;

    @Value("${sshj-monitoring.private-key-path}")
    private String privateKeyPath;

    @Value("${sshj-monitoring.known-hosts-path}")
    private String knownHostsPath;

    public enum ContainerStatus {
        CREATED, RUNNING, PAUSED, RESTARTING, EXITED, REMOVING, DEAD
    }

    public JsonNode listContainers(String host, int port, String username)
            throws IOException {
        return execute(host, port, username, LIST_CONTAINERS);
    }

    public JsonNode listContainers(String host, int port, String username, ContainerStatus status) throws IOException {
        
        Objects.requireNonNull(status, "Container status is required");
        String filter = " --data-urlencode 'filters={\"status\":[\"%s\"]}'".formatted(status.name().toLowerCase(Locale.ROOT));
        return execute(host, port, username, LIST_CONTAINERS + filter);
    }

    private JsonNode execute(String host, int port, String username,
                             String command) throws IOException {
        try (SSHClient ssh = new SSHClient()) {
            ssh.setConnectTimeout(10_000);
            ssh.setTimeout(30_000);
            ssh.loadKnownHosts(new File(knownHostsPath));
            ssh.connect(host, port);
            ssh.authPublickey(username, ssh.loadKeys(privateKeyPath));

            try (Session session = ssh.startSession();
                 Session.Command remote = session.exec(command)) {

                byte[] stdout = remote.getInputStream().readAllBytes();
                String stderr = new String(
                        remote.getErrorStream().readAllBytes(), StandardCharsets.UTF_8
                ).strip();

                remote.join(5, TimeUnit.SECONDS);
                Integer exitCode = remote.getExitStatus();

                if (exitCode == null) {
                    throw new IOException("VM returned no exit status: " + host);
                }
                if (exitCode != 0) {
                    throw new IOException("Docker command failed on %s (exit %d): %s"
                            .formatted(host, exitCode, stderr));
                }

                JsonNode containers = objectMapper.readTree(stdout);
                if (containers == null || !containers.isArray()) {
                    throw new IOException("Expected a Docker container array from " + host);
                }

                return containers;
            }
        }
    }
}