package com.kamalkavin96.backend.aiven.dto.client.service.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;

import jakarta.validation.constraints.Pattern;

@JsonIgnoreProperties(ignoreUnknown = true)
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenServiceMaintenanceDto(

        @Pattern(
                regexp = "monday|tuesday|wednesday|thursday|friday|saturday|sunday"
        )
        String dow,

        @Pattern(
                regexp = "([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]"
        )
        String time

) {
}