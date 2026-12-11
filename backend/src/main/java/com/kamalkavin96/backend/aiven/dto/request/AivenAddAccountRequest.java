package com.kamalkavin96.backend.aiven.dto.request;

import jakarta.validation.constraints.NotBlank;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Getter
@Setter
@NoArgsConstructor
@ToString
public class AivenAddAccountRequest {

    @NotBlank(message = "API token is required")

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)

    @ToString.Exclude

    private String apiToken;
}