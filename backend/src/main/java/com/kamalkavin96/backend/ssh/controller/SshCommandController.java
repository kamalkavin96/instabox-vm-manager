package com.kamalkavin96.backend.ssh.controller;

import com.kamalkavin96.backend.ssh.dto.request.*;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.Map;

// @RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/ssh/vms")
public class SshCommandController {

    private final SshSessionManager sshManager;

    @PostMapping("/{vmId}/commands")
    public SshCommandResult execute(

            @PathVariable String vmId,

            @Valid @RequestBody
            SshCommandRequest request

    ) throws IOException {

        return sshManager.execute(vmId, request);
    }

    @PostMapping("/commands")
    public Map<String, SshCommandResult> executeOnAll(

            @Valid @RequestBody
            SshBulkCommandRequest request

    ) {

        return sshManager.executeOnAll(

                request.request(),

                request.vmIds()
        );
    }

    @PostMapping(
            value = "/{vmId}/commands/text",
            consumes = MediaType.TEXT_PLAIN_VALUE
    )
    public SshCommandResult executeText(

            @PathVariable String vmId,

            @RequestBody String command,

            @RequestParam(defaultValue = "false")
            boolean persistent,

            @RequestParam(required = false)
            Integer timeoutMs

    ) throws IOException {

        var request = SshCommandRequest.builder()

                .command(command)

                .persistent(persistent)

                .timeoutMs(timeoutMs)

                .build();

        return sshManager.execute(vmId, request);
    }
}