package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresPoolListResponse(

        ServicePools service,

        String message,

        List<AivenErrorDto> errors

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ServicePools(

            @JsonProperty("service_name")
            String serviceName,

            @JsonProperty("service_type")
            String serviceType,

            @JsonProperty("connection_pools")
            List<AivenPostgresPoolDto> connectionPools

    ) {
    }
}