package com.kamalkavin96.backend.aiven.dto.client.postgresql.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.*;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenPostgresPoolUpdateRequest(

        @Size(min = 1, max = 63) String database,

        @Size(min = 1, max = 64) String username,

        @Pattern(regexp = "session|transaction|statement") @JsonProperty("pool_mode") String poolMode,

        @Min(1) @Max(10000) @JsonProperty("pool_size") Integer poolSize

) {

    public boolean isEmpty() {

        return database == null &&
                username == null &&
                poolMode == null &&
                poolSize == null;
    }
}