package com.kamalkavin96.backend.oracle.model;

public record OracleCredentials(

        String tenancyId,
        String userId,
        String fingerprint,
        String region,
        String privateKey,
        String passphrase
    ) {
        @Override
        public String toString() {
            return "OracleCredentials["
                    + "tenancyId="
                    + tenancyId
                    + ", userId="
                    + userId
                    + ", region="
                    + region
                    + ", credentials=[REDACTED]]";
        }
}
