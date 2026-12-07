package com.kamalkavin96.backend.oracle.dto.response.heatwave;

import java.time.OffsetDateTime;

public record OracleHeatWaveClusterResponse(

        String shapeName,

        Integer clusterSize,

        String lifecycleState,

        String lifecycleDetails,

        OffsetDateTime timeCreated,

        OffsetDateTime timeUpdated

) {
}