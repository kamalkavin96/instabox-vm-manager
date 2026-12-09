package com.kamalkavin96.backend.instabox.filemanager.client;

import java.io.File;
import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;

import jakarta.annotation.PostConstruct;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpConfigEntity;

import com.kamalkavin96.backend.instabox.repository.InstaBoxSftpConfigRepository;

import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;

import com.kamalkavin96.backend.instabox.filemanager.properties.FileManagerProperties;

import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.sftp.SFTPClient;
import net.schmizz.sshj.userauth.method.AuthNone;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class SftpConnectionFactory {

    private final InstaBoxSftpConfigRepository configRepository;

    private final InstaboxMachineRepository machineRepository;

    private final FileManagerProperties properties;

    private final ConcurrentHashMap<String, Semaphore>
            machineConnections = new ConcurrentHashMap<>();

    private Semaphore globalConnections;

    // =========================================================
    // INITIALIZATION
    // =========================================================

    @PostConstruct
    public void initialize() {

        if (properties.getMaxConcurrentConnections() < 1
                || properties.getMaxConcurrentConnectionsPerMachine() < 1
                || properties.getConnectionTimeoutMs() < 1
                || properties.getSocketTimeoutMs() < 1) {

            throw new IllegalStateException(
                    "Invalid file manager connection configuration");
        }

        globalConnections = new Semaphore(
                properties.getMaxConcurrentConnections(),
                true
        );
    }

    // =========================================================
    // OPEN CONNECTION
    // =========================================================

    public SftpSession open(String machineId) {

        requireEnabled();

        InstaBoxSftpConfigEntity config =
                findConfiguration(machineId);

        Semaphore machineSemaphore =
                machineConnections.computeIfAbsent(
                        machineId,
                        id -> new Semaphore(
                                properties
                                        .getMaxConcurrentConnectionsPerMachine(),
                                true
                        )
                );

        if (!globalConnections.tryAcquire()) {

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "File manager connection limit reached");
        }

        if (!machineSemaphore.tryAcquire()) {

            globalConnections.release();

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Machine SFTP connection limit reached");
        }

        Runnable release = () -> {

            machineSemaphore.release();

            globalConnections.release();
        };

        SSHClient sshClient = null;

        try {

            sshClient = new SSHClient();

            configureClient(sshClient);

            sshClient.connect(
                    config.getHost(),
                    config.getPort()
            );

            authenticate(sshClient, config);

            SFTPClient sftpClient =
                    sshClient.newSFTPClient();

            return new SftpSession(
                    sshClient,
                    sftpClient,
                    release
            );

        } catch (Exception exception) {

            closeQuietly(sshClient);

            release.run();

            log.warn(
                    "SFTP connection failed: machineId={}, error={}",
                    machineId,
                    exception.getClass().getSimpleName()
            );

            if (exception instanceof ResponseStatusException response) {

                throw response;
            }

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to establish SFTP connection");
        }
    }

    // =========================================================
    // CLIENT CONFIGURATION
    // =========================================================

    private void configureClient(
            SSHClient client) throws IOException {

        client.setConnectTimeout(
                properties.getConnectionTimeoutMs());

        client.setTimeout(
                properties.getSocketTimeoutMs());

        String knownHostsPath =
                properties.getKnownHostsPath();

        if (!StringUtils.hasText(knownHostsPath)) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "SFTP host verification is not configured");
        }

        File knownHostsFile = new File(knownHostsPath);

        if (!knownHostsFile.isFile()
                || !knownHostsFile.canRead()) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "SFTP known hosts file is unavailable");
        }

        client.loadKnownHosts(knownHostsFile);
    }

    // =========================================================
    // AUTHENTICATION
    // =========================================================

    private void authenticate(
            SSHClient client,
            InstaBoxSftpConfigEntity config)
            throws IOException {

        String privateKey =
                config.getSecretKeyCiphertext();

        if (StringUtils.hasText(privateKey)) {

            /*
             * Existing InstaBoxSftpConfigService currently stores
             * the raw private key.
             *
             * Replace this with decryption when encrypted
             * credential storage is implemented.
             */

            var keyProvider = client.loadKeys(
                    privateKey,
                    null,
                    null
            );

            client.authPublickey(
                    config.getUsername(),
                    keyProvider
            );

        } else {

            client.auth(
                    config.getUsername(),
                    new AuthNone()
            );
        }
    }

    // =========================================================
    // CONFIGURATION LOOKUP
    // =========================================================

    public boolean isConfigured(String machineId) {

        requireMachine(machineId);

        return configRepository
                .findByMachineId(machineId)
                .isPresent();
    }

    private InstaBoxSftpConfigEntity findConfiguration(
            String machineId) {

        requireMachine(machineId);

        InstaBoxSftpConfigEntity config =
                configRepository.findByMachineId(machineId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "SFTP configuration is not available"
                                )
                        );

        if (!StringUtils.hasText(config.getHost())
                || !StringUtils.hasText(config.getUsername())
                || config.getPort() == null
                || config.getPort() < 1
                || config.getPort() > 65535) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid SFTP configuration");
        }

        return config;
    }

    private void requireMachine(String machineId) {

        if (!StringUtils.hasText(machineId)
                || machineRepository
                        .findByMachineId(machineId)
                        .isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Machine not found");
        }
    }

    private void requireEnabled() {

        if (!properties.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "File manager is disabled");
        }
    }

    private void closeQuietly(SSHClient client) {

        if (client == null) {

            return;
        }

        try {

            client.close();

        } catch (IOException exception) {

            log.debug("Unable to close failed SFTP connection");
        }
    }
}