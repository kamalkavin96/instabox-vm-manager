package com.kamalkavin96.backend.oracle.dto.response.heatwave;

import java.time.OffsetDateTime;

public record OracleHeatWaveOperationResponse(

        String operation,

        String status,

        String dbSystemId,

        String workRequestId,

        OffsetDateTime requestedAt

) {
}