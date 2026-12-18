package com.kamalkavin96.backend.ssh.controller;

import com.kamalkavin96.backend.ssh.dto.response.ShellStatusDto;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.*;

import java.io.IOException;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/ssh/vms/{vmId}/shell")
public class SshShellController {
    private final SshSessionManager sshManager;

    @GetMapping
    public ShellStatusDto getStatus(
            @PathVariable
            String vmId
    ) {
        return sshManager.getShellStatus(vmId);
    }

    @PostMapping("/restart")
    public ShellStatusDto restart(
            @PathVariable
            String vmId
    ) throws IOException {
        return sshManager.restartShell(vmId);
    }

    @DeleteMapping
    public ShellStatusDto close(
            @PathVariable
            String vmId
    ) {
        return sshManager.closeShell(vmId);
    }
}
