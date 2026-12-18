package com.kamalkavin96.backend.ssh.controller;

import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;
import com.kamalkavin96.backend.ssh.dto.response.*;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/ssh/vms")
public class SshConnectionController {
    private final SshSessionManager sshManager;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SshConnectionStatusDto register(
            @Valid
            @RequestBody
            SshConnectionDto request,
            @RequestParam(defaultValue = "true")
            boolean connect
    ) {
        return connect ? sshManager.registerAndConnect(request) : sshManager.register(request);
    }

    @PostMapping("/bulk")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SshConnectionStatusDto> registerAll(
            @Valid
            @RequestBody
            List<@Valid SshConnectionDto> requests
    ) {
        return sshManager.registerAll(requests);
    }

    @GetMapping
    public List<SshConnectionStatusDto> getAll(
            @RequestParam(required = false)
            SshConnectionStatus status
    ) {
        return sshManager.getAllStatuses(status);
    }

    @GetMapping("/summary")
    public SshSummaryDto getSummary() {
        return sshManager.getSummary();
    }

    @GetMapping("/{vmId}")
    public SshConnectionDetailsDto getDetails(
            @PathVariable
            String vmId
    ) {
        return sshManager.getDetails(vmId);
    }

    @GetMapping("/{vmId}/status")
    public SshConnectionStatusDto getStatus(
            @PathVariable
            String vmId
    ) {
        return sshManager.getStatus(vmId);
    }

    @GetMapping("/{vmId}/events")
    public List<SshEventDto> getEvents(
            @PathVariable
            String vmId
    ) {
        return sshManager.getEvents(vmId);
    }

    @PostMapping("/{vmId}/connect")
    public SshConnectionStatusDto connect(
            @PathVariable
            String vmId
    ) {
        return sshManager.connect(vmId);
    }

    @PostMapping("/{vmId}/reconnect")
    public SshConnectionStatusDto reconnect(
            @PathVariable
            String vmId
    ) {
        return sshManager.reconnect(vmId);
    }

    @PostMapping("/{vmId}/disconnect")
    public SshConnectionStatusDto disconnect(
            @PathVariable
            String vmId
    ) {
        return sshManager.disconnect(vmId);
    }

    @DeleteMapping("/{vmId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(
            @PathVariable
            String vmId
    ) {
        sshManager.remove(vmId);
    }
}
