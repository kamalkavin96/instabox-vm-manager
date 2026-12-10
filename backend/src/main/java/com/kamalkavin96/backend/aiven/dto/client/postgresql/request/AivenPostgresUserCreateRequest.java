package com.kamalkavin96.backend.aiven.dto.client.postgresql.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenPostgresUserCreateRequest(

        @NotBlank @Size(max = 64) String username,

        @Valid @JsonProperty("access_control") AccessControl accessControl

) {

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AccessControl(

            @JsonProperty("pg_allow_replication") Boolean pgAllowReplication

    ) {
    }
}