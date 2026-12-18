package com.kamalkavin96.backend.oracle.dto.request.tenancy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record OracleTenancyCreateRequest(

        @NotBlank
        @Size(max = 255)
        String accountName,

        @NotBlank
        @Size(max = 512)
        @Pattern(regexp = "^ocid1\\.tenancy\\..+$")
        String tenancyId,

        @NotBlank
        @Size(max = 512)
        @Pattern(regexp = "^ocid1\\.user\\..+$")
        String userId,

        @NotBlank
        @Pattern(regexp = "^(?i:[0-9a-f]{2}:){15}[0-9a-fA-F]{2}$")
        String fingerprint,

        @NotBlank
        @Size(max = 100)
        String region,

        @NotBlank
        @Size(max = 32768)
        String privateKey,

        @Size(max = 1024)
        String passphrase
    ) {
        @Override
        public String toString() {
            return "OracleTenancyCreateRequest["
                    + "accountName="
                    + accountName
                    + ", tenancyId="
                    + tenancyId
                    + ", userId="
                    + userId
                    + ", region="
                    + region
                    + ", privateKey=[REDACTED]"
                    + ", passphrase=[REDACTED]]";
        }
}
