package com.kamalkavin96.backend.instabox.dto.client.response.ports;

import java.time.OffsetDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record InstaboxPortListResponseDto(

        Boolean enabled,
        List<Port> ports

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Port(

            @JsonProperty("id")
            String portId,

            String machineId,

            @JsonProperty("port")
            Integer portNumber,

            @JsonProperty("name")
            String portName,

            String protocol,
            String url,
            OffsetDateTime createdAt,
            String access,
            OffsetDateTime expiresAt

    ) {}
}