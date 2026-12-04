package com.kamalkavin96.backend.ssh.controller;

import com.kamalkavin96.backend.ssh.dto.*;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ssh/vms")
@RequiredArgsConstructor
public class SshController {

    private final SshSessionManager manager;

    // ----- registry -----

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SshConnectionStatusDto register(@Valid @RequestBody SshConnectionDto request) {
        return manager.registerAndConnect(request);
    }

    @PostMapping("/bulk")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SshConnectionStatusDto> registerAll(@RequestBody List<@Valid SshConnectionDto> requests) {
        return manager.registerAll(requests);
    }

    @GetMapping
    public List<SshConnectionStatusDto> list(@RequestParam(required = false) SshConnectionStatus status) {
        return manager.getAllStatuses(status);
    }

    @GetMapping("/summary")
    public SshSummaryDto summary() {
        return manager.getSummary();
    }

    @GetMapping("/{vmId}")
    public SshConnectionDetailsDto details(@PathVariable String vmId) {
        return manager.getDetails(vmId);
    }

    @GetMapping("/{vmId}/status")
    public SshConnectionStatusDto status(@PathVariable String vmId) {
        return manager.getStatus(vmId);
    }

    @GetMapping("/{vmId}/events")
    public List<SshEventDto> events(@PathVariable String vmId) {
        return manager.getEvents(vmId);
    }

    @DeleteMapping("/{vmId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable String vmId) {
        manager.remove(vmId);
    }

    // ----- connection control -----

    @PostMapping("/{vmId}/connect")
    public SshConnectionStatusDto connect(@PathVariable String vmId) {
        return manager.connect(vmId);
    }

    @PostMapping("/{vmId}/reconnect")
    public SshConnectionStatusDto reconnect(@PathVariable String vmId) {
        return manager.reconnect(vmId);
    }

    @PostMapping("/{vmId}/disconnect")
    public SshConnectionStatusDto disconnect(@PathVariable String vmId) {
        return manager.disconnect(vmId);
    }

    // ----- commands -----

    @PostMapping("/{vmId}/commands")
    public SshCommandResult execute(@PathVariable String vmId, @Valid @RequestBody SshCommandRequest request) throws IOException {
        return manager.execute(vmId, request);
    }

    /** Optional ?vmIds=vm-1&vmIds=vm-2 limits the targets; default is every registered VM. */
    @PostMapping("/commands")
    public Map<String, SshCommandResult> executeAll(@Valid @RequestBody SshCommandRequest request,
                                                    @RequestParam(required = false) List<String> vmIds) {
        return manager.executeOnAll(request, vmIds);
    }

    // ----- persistent shell -----

    @GetMapping("/{vmId}/shell")
    public ShellStatusDto shell(@PathVariable String vmId) {
        return manager.getShellStatus(vmId);
    }

    @PostMapping("/{vmId}/shell/restart")
    public ShellStatusDto restartShell(@PathVariable String vmId) throws IOException {
        return manager.restartShell(vmId);
    }

    @DeleteMapping("/{vmId}/shell")
    public ShellStatusDto closeShell(@PathVariable String vmId) throws IOException {
        return manager.closeShell(vmId);
    }

    @PostMapping(value = "/{vmId}/commands/text", produces = MediaType.TEXT_PLAIN_VALUE)
public ResponseEntity<String> executeText(@PathVariable String vmId, @Valid @RequestBody SshCommandRequest request) throws IOException {
    SshCommandResult result = manager.execute(vmId, request);
    String stdout = result.stdout() == null ? "" : result.stdout();
    String stderr = result.stderr() == null ? "" : result.stderr();
    String body = stderr.isBlank() ? stdout : stdout + (stdout.isEmpty() || stdout.endsWith("\n") ? "" : "\n") + stderr;
    HttpStatus status = result.timedOut() ? HttpStatus.GATEWAY_TIMEOUT : HttpStatus.OK;
    return ResponseEntity.status(status)
            .header("X-Exit-Code", String.valueOf(result.exitCode()))
            .header("X-Execution-Ms", String.valueOf(result.executionTimeMs()))
            .body(body.endsWith("\n") ? body : body + "\n");
}
}
