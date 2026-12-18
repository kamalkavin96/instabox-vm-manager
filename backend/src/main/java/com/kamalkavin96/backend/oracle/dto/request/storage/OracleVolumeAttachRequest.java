package com.kamalkavin96.backend.oracle.dto.request.storage;

import jakarta.validation.constraints.NotBlank;

public record OracleVolumeAttachRequest(

        @NotBlank
        String instanceId,

        String displayName,
        Boolean readOnly,
        Boolean shareable
    ) {}
