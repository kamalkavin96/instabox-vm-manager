package com.kamalkavin96.backend.oracle.dto.request.heatwave;

import jakarta.validation.constraints.Size;

public record OracleHeatWaveUpdateRequest(

        @Size(min = 1, max = 255)
        String displayName,

        String description
    ) {}
