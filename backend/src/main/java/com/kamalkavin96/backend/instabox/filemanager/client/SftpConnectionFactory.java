package com.kamalkavin96.backend.instabox.filemanager.client;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpConfigEntity;
import com.kamalkavin96.backend.instabox.filemanager.properties.FileManagerProperties;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSftpConfigRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;
import com.kamalkavin96.backend.ssh.enums.SshAuthType;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.model.*;
import com.kamalkavin96.backend.ssh.service.SshSftpService;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.io.File;
import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class SftpConnectionFactory {
    private final InstaBoxSftpConfigRepository configRepository;
    private final InstaboxMachineRepository machineRepository;
    private final FileManagerProperties properties;
    private final SshSftpService sftpService;

    @PostConstruct
    public void initialize() {
        if (properties.getConnectionTimeoutMs() < 1 || properties.getSocketTimeoutMs() < 1
                || properties.getMaxDirectoryEntries() < 1
                || properties.getReadAheadRequests() < 1 || properties.getReadAheadRequests() > 64
                || properties.getMaxPendingWrites() < 1 || properties.getMaxPendingWrites() > 64) {
            throw new IllegalStateException("Invalid file manager configuration");
        }
    }

    public SftpSession open(String machineId) {
        return open(machineId, false);
    }

    public SftpSession open(String machineId, boolean transfer) {
        if (!properties.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "File manager is disabled");
        }

        // Keep the authoritative DB checks on every request. No stale credential cache.
        requireMachine(machineId);
        var entity = configRepository.findByMachineId(machineId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.CONFLICT, "SFTP configuration is not available"));
        if (!StringUtils.hasText(entity.getHost()) || !StringUtils.hasText(entity.getUsername())
                || entity.getPort() == null || entity.getPort() < 1 || entity.getPort() > 65535) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invalid SFTP configuration");
        }
        String knownHosts = properties.getKnownHostsPath();
        if (!StringUtils.hasText(knownHosts)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "SFTP host verification is not configured");
        }
        File file = new File(knownHosts);
        if (!file.isFile() || !file.canRead()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "SFTP known hosts file is unavailable");
        }

        try {
            return new SftpSession(sftpService.open(toConfig(machineId, entity, knownHosts), transfer));
        } catch (VmBusyException exception) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, exception.getMessage());
        } catch (VmUnavailableException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "SFTP transport is unavailable");
        } catch (IOException | RuntimeException exception) {
            log.warn("SFTP lease failed: machineId={}, type={}", machineId, exception.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Unable to establish SFTP channel");
        }
    }

    private SshConnectionConfig toConfig(String machineId, InstaBoxSftpConfigEntity entity, String knownHosts) {
        // The uploaded Instabox service currently stores the key as raw text.
        // If encrypted storage is added later, decrypt here before constructing auth.
        String key = entity.getSecretKeyCiphertext();
        boolean hasKey = StringUtils.hasText(key);
        var auth = new SshAuthenticationConfig(hasKey ? SshAuthType.PUBLIC_KEY : SshAuthType.NONE,
                null, null, hasKey ? key : null, null);
        return new SshConnectionConfig(machineId, machineId, entity.getHost(), entity.getPort(),
                entity.getUsername(), true, auth,
                new SshHostKeyConfig(HostKeyVerificationType.KNOWN_HOSTS, knownHosts, null),
                new SshTimeoutConfig(properties.getConnectionTimeoutMs(), properties.getSocketTimeoutMs(), 60000, 30),
                new SshRetryConfig(false, 0, 5000, 60000),
                new SshShellConfig(false, "xterm", 120, 40, 1048576),
                new SshMachineMetadata(null, "INSTABOX", null, null, null, "Linux",
                        null, null, null, null));
    }

    public boolean isConfigured(String machineId) {
        requireMachine(machineId);
        return configRepository.findByMachineId(machineId).isPresent();
    }

    private void requireMachine(String machineId) {
        if (!StringUtils.hasText(machineId) || machineRepository.findByMachineId(machineId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine not found");
        }
    }
}
