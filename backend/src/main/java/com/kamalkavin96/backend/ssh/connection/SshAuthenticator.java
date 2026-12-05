package com.kamalkavin96.backend.ssh.connection;

import com.kamalkavin96.backend.ssh.model.SshAuthenticationConfig;
import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;

import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.userauth.keyprovider.KeyProvider;
import net.schmizz.sshj.userauth.method.AuthKeyboardInteractive;
import net.schmizz.sshj.userauth.method.AuthNone;
import net.schmizz.sshj.userauth.method.PasswordResponseProvider;
import net.schmizz.sshj.userauth.password.PasswordUtils;

import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class SshAuthenticator {

    public void authenticate(
            SSHClient client,
            SshConnectionConfig config) throws IOException {

        var auth = config.authentication();
        String username = config.username();

        switch (auth.type()) {

            case NONE ->
                client.auth(username, new AuthNone());

            case PASSWORD ->
                client.authPassword(
                        username,
                        auth.password());

            case PUBLIC_KEY ->
                client.authPublickey(
                        username,
                        loadPrivateKey(client, auth));

            case KEYBOARD_INTERACTIVE -> {

                var passwordFinder = PasswordUtils.createOneOff(
                        auth.password().toCharArray());

                var responseProvider = new PasswordResponseProvider(
                        passwordFinder);

                client.auth(
                        username,
                        new AuthKeyboardInteractive(responseProvider));
            }
        }
    }

    private KeyProvider loadPrivateKey(
            SSHClient client,
            SshAuthenticationConfig auth) throws IOException {

        if (hasText(auth.privateKeyContent())) {

            var passwordFinder = hasText(auth.passphrase())
                    ? PasswordUtils.createOneOff(
                            auth.passphrase().toCharArray())
                    : null;

            return client.loadKeys(
                    auth.privateKeyContent(),
                    null,
                    passwordFinder);
        }

        return hasText(auth.passphrase())
                ? client.loadKeys(
                        auth.privateKeyPath(),
                        auth.passphrase())
                : client.loadKeys(auth.privateKeyPath());
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}