package com.kamalkavin96.backend.oracle.dto.request.compartment;

import jakarta.validation.constraints.NotBlank;

public record OracleCompartmentMoveRequest(

        @NotBlank
        String targetCompartmentId
    ) {}
