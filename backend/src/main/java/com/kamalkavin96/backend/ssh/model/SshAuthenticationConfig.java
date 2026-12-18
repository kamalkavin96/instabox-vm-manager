package com.kamalkavin96.backend.ssh.model;

import com.kamalkavin96.backend.ssh.enums.SshAuthType;

public record SshAuthenticationConfig(

        SshAuthType type,
        String password,
        String privateKeyPath,
        String privateKeyContent,
        String passphrase
    ) {
        @Override
        public String toString() {
            return "SshAuthenticationConfig[type=" + type + ", credentials=REDACTED]";
        }
}
