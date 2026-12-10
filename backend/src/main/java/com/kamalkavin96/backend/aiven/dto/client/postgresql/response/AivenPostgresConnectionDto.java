package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresConnectionDto(

        @JsonProperty("service_name") String serviceName,

        @JsonProperty("service_type") String serviceType,

        @JsonProperty("service_version") String serviceVersion,

        String project,

        String state,

        @JsonProperty("service_uri_params") ConnectionParameters connectionParameters

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ConnectionParameters(

            String host,

            Integer port,

            String dbname,

            String user,

            String sslmode

    ) {
    }
}