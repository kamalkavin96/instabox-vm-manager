package com.kamalkavin96.backend.gcp.dto.request.organization;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GcpAccountRequest(

        @NotBlank
        @Size(max = 255)
        String accountName,

        @NotBlank
        @Size(max = 65536)
        String credentialsJson

) {

    @Override
    public String toString() {

        return "GcpAccountRequest[accountName="
                + accountName
                + ", credentialsJson=REDACTED]";
    }
}