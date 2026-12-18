package com.kamalkavin96.backend.instabox.dto.client.response.ssh;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response containing issued SSH token and connection details.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record InstaboxSshTockenResponseDto(

        @JsonProperty("id")
        String tokenId,

        String name,
        String machineId,
        String host,
        Integer port,
        String token,
        String command,
        String moshCommand,
        String hostKeyFingerprint,
        Boolean background,
        Boolean backgroundActive
    ) {}
