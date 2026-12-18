package com.kamalkavin96.backend.mongodb.atlas.account.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AtlasUpdateCredentialsRequest(

        @NotNull
        AtlasAuthType authType,

        @Size(max = 255)
        String publicKey,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @Size(max = 4096)
        String privateKey,

        @Size(max = 255)
        String clientId,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @Size(max = 4096)
        String clientSecret
    ) {
        @Override
        public String toString() {
            return "AtlasUpdateCredentialsRequest[" + "authType=" + authType + ", credentials=REDACTED]";
        }
}
