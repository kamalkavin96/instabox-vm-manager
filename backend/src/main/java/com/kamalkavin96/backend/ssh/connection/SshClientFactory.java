package com.kamalkavin96.backend.ssh.connection;

import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;

import lombok.RequiredArgsConstructor;

import net.schmizz.keepalive.KeepAliveProvider;
import net.schmizz.sshj.DefaultConfig;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.transport.DisconnectListener;

import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class SshClientFactory {

    private final SshAuthenticator authenticator;
    private final SshHostKeyVerifier hostKeyVerifier;

    public SSHClient createClient(
            SshConnectionConfig config,
            DisconnectListener listener) throws IOException {

        DefaultConfig sshConfig = new DefaultConfig();

        sshConfig.setKeepAliveProvider(
                KeepAliveProvider.KEEP_ALIVE);

        SSHClient client = new SSHClient(sshConfig);

        try {

            if (listener != null) {
                client.getTransport()
                        .setDisconnectListener(listener);
            }

            hostKeyVerifier.configure(client, config);

            client.setConnectTimeout(
                    config.timeout().connectTimeoutMs());

            client.setTimeout(
                    config.timeout().socketTimeoutMs());

            client.connect(
                    config.host(),
                    config.port());

            authenticator.authenticate(client, config);

            client.getConnection()
                    .getKeepAlive()
                    .setKeepAliveInterval(
                            config.timeout()
                                    .keepAliveIntervalSeconds());

            return client;

        } catch (IOException | RuntimeException exception) {

            try {
                client.close();
            } catch (IOException closeError) {
                exception.addSuppressed(closeError);
            }

            throw exception;
        }
    }
}