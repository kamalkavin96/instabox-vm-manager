package com.kamalkavin96.backend.oracle.dto.response.compartment;

import java.util.List;

public record OracleCompartmentTreeResponse(

        OracleCompartmentResponse compartment,
        List<OracleCompartmentTreeResponse> children
    ) {}
