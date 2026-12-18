package com.kamalkavin96.backend.instabox.dto.client.response.ssh;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * Response containing SSH token metadata for a machine.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record InstaboxSshMetaResponseDto(

        List<Token> tokens
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Token(

                @JsonProperty("id")
                String tokenId,

                String name,
                OffsetDateTime createdAt
            ) {}
}
