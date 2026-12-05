package com.kamalkavin96.backend.ssh.connection;

import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.transport.verification.PromiscuousVerifier;

import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class SshHostKeyVerifier {

    private final SshManagerProperties properties;

    public void configure(
            SSHClient client,
            SshConnectionConfig config) throws IOException {

        var hostKey = config.hostKey();

        if (hostKey == null ||
                hostKey.verificationType() == null) {

            throw new IllegalArgumentException(
                    "Host key verification configuration is required"
            );
        }

        log.debug(
                "Configuring SSH host key verification: vmId={}, mode={}",
                config.vmId(),
                hostKey.verificationType()
        );

        switch (hostKey.verificationType()) {

            case KNOWN_HOSTS ->
                    configureKnownHosts(
                            client,
                            hostKey.knownHostsPath()
                    );

            case FINGERPRINT ->
                    configureFingerprint(
                            client,
                            hostKey.fingerprint()
                    );

            case INSECURE ->
                    configureInsecure(
                            client,
                            config.vmId()
                    );
        }
    }

    private void configureKnownHosts(
            SSHClient client,
            String knownHostsPath) throws IOException {

        if (knownHostsPath == null ||
                knownHostsPath.isBlank()) {

            client.loadKnownHosts();

            log.debug("Default known_hosts file loaded");

            return;
        }

        File knownHostsFile = new File(knownHostsPath);

        if (!knownHostsFile.isFile() ||
                !knownHostsFile.canRead()) {

            throw new IOException(
                    "Known hosts file is missing or unreadable"
            );
        }

        client.loadKnownHosts(knownHostsFile);

        log.debug("Custom known_hosts file loaded");
    }

    private void configureFingerprint(
            SSHClient client,
            String fingerprint) {

        if (fingerprint == null ||
                fingerprint.isBlank()) {

            throw new IllegalArgumentException(
                    "Host key fingerprint is required"
            );
        }

        String value = fingerprint.trim();

        if (value.equalsIgnoreCase("KNOWN_HOSTS") ||
                value.equalsIgnoreCase("FINGERPRINT") ||
                value.equalsIgnoreCase("INSECURE")) {

            throw new IllegalArgumentException(
                    "Host key verification mode cannot be used as a fingerprint"
            );
        }

        client.addHostKeyVerifier(value);

        log.debug("SSH fingerprint verifier configured");
    }

    private void configureInsecure(
            SSHClient client,
            String vmId) {

        if (!properties.isAllowInsecureHostKey()) {

            throw new IllegalArgumentException(
                    "Insecure host key verification is disabled"
            );
        }

        log.warn(
                "Insecure SSH host key verification enabled: vmId={}",
                vmId
        );

        client.addHostKeyVerifier(
                new PromiscuousVerifier()
        );
    }
}