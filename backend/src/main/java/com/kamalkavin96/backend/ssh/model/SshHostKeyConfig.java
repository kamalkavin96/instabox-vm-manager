package com.kamalkavin96.backend.ssh.model;

import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;

public record SshHostKeyConfig(

        HostKeyVerificationType verificationType,
        String knownHostsPath,
        String fingerprint
    ) {}
