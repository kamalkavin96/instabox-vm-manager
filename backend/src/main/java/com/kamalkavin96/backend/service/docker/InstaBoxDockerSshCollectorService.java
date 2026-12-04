package com.kamalkavin96.backend.service.docker;

import com.kamalkavin96.backend.entity.instabox.InstaBoxSftpConfig;
import com.kamalkavin96.backend.entity.instabox.InstaBoxSshConfig;
import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.repository.instabox.InstaBoxSftpConfigRepository;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerSyncService.DockerMachinePayloads;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class InstaBoxDockerSshCollectorService {

    private static final String DEFAULT_SSH_HOST = "ssh.instabox.sh";
    private static final int DEFAULT_SSH_PORT = 2222;

    private static final String PATH_CONTAINERS = "/containers/json?all=1";
    private static final String PATH_IMAGES = "/images/json";
    private static final String PATH_NETWORKS = "/networks";
    private static final String PATH_VOLUMES = "/volumes";

    private final InstaBoxSftpConfigRepository sftpConfigRepository;
    private final SshDockerSocketExecutor socketExecutor;
    private final InstaBoxDockerSyncService dockerSyncService;

    @Value("${sshj-monitoring.private-key-path:${user.home}/.ssh/instabox_ed25519}")
    private String privateKeyPath;

    @Autowired(required = false)
    private SecretKeyCiphertextResolver secretKeyResolver;

    @FunctionalInterface
    public interface SecretKeyCiphertextResolver {
        String resolve(String secretKeyCiphertext);
    }

    // public Optional<DockerMachinePayloads> collectAndSyncIfConfigured(String machineId) {
    //     Optional<InstaBoxSftpConfig> configOpt = sftpConfigRepository.findByMachineId(machineId);
    //     if (configOpt.isEmpty()) {
    //         log.debug(
    //                 "No InstaBox SSH/SFTP config found for machineId={}; skipping Docker sync",
    //                 machineId);
    //         return Optional.empty();
    //     }
    //     return Optional.of(collectAndSyncWithConfig(configOpt.get()));
    // }

    public DockerMachinePayloads collectAndSync(InstaboxMachine machine) {
        InstaBoxSftpConfig config =
                sftpConfigRepository
                        .findByMachineId(machine.getMachineId())
                        .orElseThrow(
                                () ->
                                        new IllegalArgumentException(
                                                "No InstaBox SSH/SFTP config found for machineId: "
                                                        + machine));
        return collectAndSyncWithConfig(machine, config);
    }

    private DockerMachinePayloads collectAndSyncWithConfig(InstaboxMachine machine, InstaBoxSftpConfig config) {
        String machineId = config.getMachineId();
        try {
            DockerMachinePayloads payloads = collectDockerPayloads(config);
            config.setLastConnectedAt(Instant.now());
            config.setLastConnectionStatus("SUCCESS");
            sftpConfigRepository.save(config);

            dockerSyncService.syncMachineDocker(machineId, machine.getName(), payloads);
            return payloads;
        } catch (RuntimeException ex) {
            config.setLastConnectedAt(Instant.now());
            config.setLastConnectionStatus("FAILED");
            try {
                sftpConfigRepository.save(config);
            } catch (Exception saveEx) {
                log.debug(
                        "Could not update failed status for machineId={}: {}",
                        machineId,
                        saveEx.getMessage());
            }
            throw ex;
        }
    }

    public DockerMachinePayloads collectDockerPayloads(InstaBoxSftpConfig config) {
        String machineId = config.getMachineId();
        String username = safeTrim(config.getUsername());
        if (username == null) {
            throw new IllegalStateException("Missing SSH username for machineId=" + machineId);
        }

        InstaBoxSshConfig sshConfig = toSshConfig(config, username);

        try {
            String containersJson =
                    safeTrim(socketExecutor.callDockerApi(sshConfig, "GET", PATH_CONTAINERS, null));
            String imagesJson =
                    safeTrim(socketExecutor.callDockerApi(sshConfig, "GET", PATH_IMAGES, null));
            String networksJson =
                    safeTrim(socketExecutor.callDockerApi(sshConfig, "GET", PATH_NETWORKS, null));
            String volumesJson =
                    safeTrim(socketExecutor.callDockerApi(sshConfig, "GET", PATH_VOLUMES, null));

            return new DockerMachinePayloads(
                    containersJson != null ? containersJson : "[]",
                    imagesJson != null ? imagesJson : "[]",
                    networksJson != null ? networksJson : "[]",
                    volumesJson != null ? volumesJson : "{}");
        } catch (Exception ex) {
            String detail =
                    ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName();
            log.warn(
                    "SSH Docker collection failed for machineId={} ({}: {})",
                    machineId,
                    ex.getClass().getSimpleName(),
                    detail);
            throw new IllegalStateException(
                    "SSH Docker collection failed for machineId: " + machineId + " - " + detail,
                    ex);
        }
    }

    private InstaBoxSshConfig toSshConfig(InstaBoxSftpConfig config, String username) {
        InstaBoxSshConfig sshConfig = new InstaBoxSshConfig();
        sshConfig.setMachineId(config.getMachineId());
        sshConfig.setHost(resolveHost(config));
        sshConfig.setPort(resolvePort(config));
        sshConfig.setUsername(username);
        sshConfig.setSecretKeyCiphertext(resolveKeyMaterial(config));
        return sshConfig;
    }

    private String resolveKeyMaterial(InstaBoxSftpConfig config) {
        String rawCiphertext = safeTrim(config.getSecretKeyCiphertext());
        String resolvedSecret =
                rawCiphertext != null && secretKeyResolver != null
                        ? safeTrim(secretKeyResolver.resolve(rawCiphertext))
                        : rawCiphertext;

        if (resolvedSecret != null) {
            return resolvedSecret;
        }

        String keyPath = safeTrim(privateKeyPath);
        if (keyPath != null) {
            Path resolvedPath = Path.of(keyPath);
            if (Files.isRegularFile(resolvedPath)) {
                try {
                    return Files.readString(resolvedPath, StandardCharsets.UTF_8);
                } catch (Exception ex) {
                    log.debug(
                            "Could not read private key file {} for machineId={}: {}",
                            resolvedPath,
                            config.getMachineId(),
                            ex.getMessage());
                }
            }
        }
        return null;
    }

    private static String resolveHost(InstaBoxSftpConfig config) {
        String host = safeTrim(config.getHost());
        return host != null ? host : DEFAULT_SSH_HOST;
    }

    private static int resolvePort(InstaBoxSftpConfig config) {
        Integer port = config.getPort();
        return (port != null && port > 0) ? port : DEFAULT_SSH_PORT;
    }

    private static String safeTrim(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}