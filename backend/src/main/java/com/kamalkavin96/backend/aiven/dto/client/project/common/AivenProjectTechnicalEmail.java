package com.kamalkavin96.backend.aiven.dto.client.project.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenProjectTechnicalEmail(

        @NotBlank
        @Email
        String email

) {
}