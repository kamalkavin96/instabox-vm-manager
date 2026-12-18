package com.kamalkavin96.backend.oracle.dto.request.heatwave;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record OracleHeatWaveClusterRequest(

        @NotBlank
        String shapeName,

        @NotNull
        @Positive
        Integer clusterSize
    ) {}
