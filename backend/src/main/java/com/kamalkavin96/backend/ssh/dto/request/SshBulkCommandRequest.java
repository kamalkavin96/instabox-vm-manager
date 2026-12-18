package com.kamalkavin96.backend.ssh.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SshBulkCommandRequest(

        @Size(max = 500)
        List<String> vmIds,

        @Valid
        @NotNull
        SshCommandRequest request
    ) {}
