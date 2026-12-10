package com.kamalkavin96.backend.aiven.dto.client.postgresql.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenPostgresDatabaseCreateRequest(

        @NotBlank
        @Size(max = 40)
        String database,

        @Size(min = 1, max = 128)
        @JsonProperty("lc_collate")
        String lcCollate,

        @Size(min = 1, max = 128)
        @JsonProperty("lc_ctype")
        String lcCtype

) {
}