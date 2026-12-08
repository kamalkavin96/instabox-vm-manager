package com.kamalkavin96.backend.jobengine.dto.request;

import jakarta.validation.constraints.NotNull;

public record JobRecoveryConfigRequest(

        @NotNull
        Boolean enabled

) {
}