package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.dto.response.heatwave
        .OracleHeatWaveClusterResponse;
import com.oracle.bmc.mysql.model.HeatWaveCluster;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Date;

public final class OracleHeatWaveClusterMapper {

    private OracleHeatWaveClusterMapper() {
    }

    public static OracleHeatWaveClusterResponse toResponse(
            HeatWaveCluster cluster
    ) {

        if (cluster == null) {
            return null;
        }

        return new OracleHeatWaveClusterResponse(

                cluster.getShapeName(),

                cluster.getClusterSize(),

                cluster.getLifecycleState() == null
                        ? null
                        : cluster.getLifecycleState().getValue(),

                cluster.getLifecycleDetails(),

                toOffsetDateTime(cluster.getTimeCreated()),

                toOffsetDateTime(cluster.getTimeUpdated())

        );
    }

    private static OffsetDateTime toOffsetDateTime(
            Date date
    ) {

        return date == null
                ? null
                : date.toInstant().atOffset(ZoneOffset.UTC);
    }
}