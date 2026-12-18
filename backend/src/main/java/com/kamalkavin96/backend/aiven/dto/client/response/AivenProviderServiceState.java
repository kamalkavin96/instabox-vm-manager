package com.kamalkavin96.backend.aiven.dto.client.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenProviderServiceState(
        ServiceState service
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ServiceState(

            @JsonProperty("service_name")
            String serviceName,

            String state,

            @JsonProperty("termination_protection")
            Boolean terminationProtection

    ) {}
}