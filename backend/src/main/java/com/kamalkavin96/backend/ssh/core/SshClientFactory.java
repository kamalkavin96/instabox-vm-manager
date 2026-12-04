package com.kamalkavin96.backend.ssh.core;

import com.kamalkavin96.backend.ssh.dto.SshConnectionDto;
import lombok.extern.slf4j.Slf4j;
import net.schmizz.keepalive.KeepAliveProvider;
import net.schmizz.sshj.DefaultConfig;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.transport.DisconnectListener;
import net.schmizz.sshj.transport.verification.PromiscuousVerifier;
import net.schmizz.sshj.userauth.keyprovider.KeyProvider;
import net.schmizz.sshj.userauth.method.AuthKeyboardInteractive;
import net.schmizz.sshj.userauth.method.AuthNone;
import net.schmizz.sshj.userauth.method.PasswordResponseProvider;
import net.schmizz.sshj.userauth.password.PasswordUtils;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;

@Component
@Slf4j
public class SshClientFactory {

    /**
     * Connects and authenticates. The listener fires the moment the transport dies
     * (remote EOF, keep-alive failure, local close) so state can be updated immediately.
     */
    public SSHClient createClient(SshConnectionDto config, DisconnectListener listener) throws IOException {
        DefaultConfig sshConfig = new DefaultConfig();
        // KEEP_ALIVE (unlike the default HEARTBEAT) detects a dead peer and kills the transport.
        sshConfig.setKeepAliveProvider(KeepAliveProvider.KEEP_ALIVE);
        SSHClient ssh = new SSHClient(sshConfig);
        ssh.getTransport().setDisconnectListener(listener);
        try {
            configureHostVerification(ssh, config);
            ssh.setConnectTimeout(config.getConnectTimeoutMs());
            ssh.setTimeout(config.getSocketTimeoutMs());
            ssh.connect(config.getHost(), config.getPort());
            authenticate(ssh, config);
            ssh.getConnection().getKeepAlive().setKeepAliveInterval(config.getKeepAliveIntervalSeconds());
            return ssh;
        } catch (IOException | RuntimeException e) {
            try {
                ssh.close();
            } catch (IOException closeError) {
                e.addSuppressed(closeError);
            }
            throw e;
        }
    }

    private void configureHostVerification(SSHClient ssh, SshConnectionDto config) throws IOException {
        switch (config.getHostKeyVerification()) {
            case KNOWN_HOSTS -> {
                if (hasText(config.getKnownHostsPath())) {
                    ssh.loadKnownHosts(new File(config.getKnownHostsPath()));
                } else {
                    ssh.loadKnownHosts();
                }
            }
            case FINGERPRINT -> {
                requireText(config.getHostKeyFingerprint(), "Host key fingerprint is required");
                ssh.addHostKeyVerifier(config.getHostKeyFingerprint());
            }
            case INSECURE -> {
                log.warn("Host key verification disabled for VM: {}", config.getVmId());
                ssh.addHostKeyVerifier(new PromiscuousVerifier());
            }
        }
    }

    private void authenticate(SSHClient ssh, SshConnectionDto config) throws IOException {
        String username = config.getUsername();
        switch (config.getAuthType()) {
            case NONE -> ssh.auth(username, new AuthNone());
            case PASSWORD -> {
                requireText(config.getPassword(), "SSH password is required");
                ssh.authPassword(username, config.getPassword());
            }
            case PUBLIC_KEY -> ssh.authPublickey(username, loadPrivateKey(ssh, config));
            case KEYBOARD_INTERACTIVE -> {
                requireText(config.getPassword(), "Interactive authentication password is required");
                var responses = new PasswordResponseProvider(PasswordUtils.createOneOff(config.getPassword().toCharArray()));
                ssh.auth(username, new AuthKeyboardInteractive(responses));
            }
        }
    }

    private KeyProvider loadPrivateKey(SSHClient ssh, SshConnectionDto config) throws IOException {
        if (hasText(config.getPrivateKeyContent())) {
            var finder = hasText(config.getPassphrase()) ? PasswordUtils.createOneOff(config.getPassphrase().toCharArray()) : null;
            return ssh.loadKeys(config.getPrivateKeyContent(), null, finder);
        }
        requireText(config.getPrivateKeyPath(), "Private key path or content is required");
        return hasText(config.getPassphrase())
                ? ssh.loadKeys(config.getPrivateKeyPath(), config.getPassphrase())
                : ssh.loadKeys(config.getPrivateKeyPath());
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static void requireText(String value, String message) {
        if (!hasText(value)) {
            throw new IllegalArgumentException(message);
        }
    }
}
