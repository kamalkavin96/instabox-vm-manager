package com.kamalkavin96.backend.mongodb.atlas.auth.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasOAuthTokenResponse(

        @JsonProperty("access_token")
        String accessToken,

        @JsonProperty("token_type")
        String tokenType,

        @JsonProperty("expires_in")
        Long expiresIn
    ) {
        @Override
        public String toString() {
            return "AtlasOAuthTokenResponse{"
                    + "accessToken=REDACTED"
                    + ", tokenType="
                    + tokenType
                    + ", expiresIn="
                    + expiresIn
                    + '}';
        }
}
