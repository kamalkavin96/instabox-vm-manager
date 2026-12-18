package com.kamalkavin96.backend.ssh.dto.response;

public record ShellStatusDto(

        String vmId,
        boolean persistentShellEnabled,
        boolean open,
        String terminalType,
        int columns,
        int rows
    ) {}
