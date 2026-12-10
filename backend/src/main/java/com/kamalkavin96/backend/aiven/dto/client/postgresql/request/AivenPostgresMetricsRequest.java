package com.kamalkavin96.backend.aiven.dto.client.postgresql.request;

import com.kamalkavin96.backend.aiven.enums.AivenMetricsPeriod;

public record AivenPostgresMetricsRequest(

        AivenMetricsPeriod period

) {

    public AivenPostgresMetricsRequest {

        if (period == null) {

            period = AivenMetricsPeriod.HOUR;
        }
    }
}