package com.kamalkavin96.backend.ssh.model;

public record SshShellConfig(

        boolean persistentShell,
        String terminalType,
        int terminalColumns,
        int terminalRows,
        int maxOutputBytes
    ) {}
