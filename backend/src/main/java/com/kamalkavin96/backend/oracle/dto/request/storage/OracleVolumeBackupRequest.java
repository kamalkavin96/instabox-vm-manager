package com.kamalkavin96.backend.oracle.dto.request.storage;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record OracleVolumeBackupRequest(

        @NotBlank
        String displayName,

        @NotBlank
        @Pattern(regexp = "FULL|INCREMENTAL")
        String backupType
    ) {}
