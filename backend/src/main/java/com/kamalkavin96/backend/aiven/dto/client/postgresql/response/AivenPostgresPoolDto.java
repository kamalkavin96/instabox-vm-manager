package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresPoolDto(

        @JsonProperty("pool_name")
        String poolName,

        String database,

        String username,

        @JsonProperty("pool_mode")
        String poolMode,

        @JsonProperty("pool_size")
        Integer poolSize

) {
}