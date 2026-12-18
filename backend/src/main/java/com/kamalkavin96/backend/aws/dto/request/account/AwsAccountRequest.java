package com.kamalkavin96.backend.aws.dto.request.account;

import com.kamalkavin96.backend.aws.enums.AwsAuthenticationType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record AwsAccountRequest(

        @NotBlank
        @Size(max = 255)
        String accountName,

        @NotNull
        AwsAuthenticationType authenticationType,

        @NotBlank
        @Size(max = 50)
        String defaultRegion,

        @Size(max = 256)
        String accessKeyId,

        @Size(max = 512)
        String secretAccessKey,

        @Size(max = 16384)
        String sessionToken,

        @Size(max = 2048)
        String roleArn,

        @Size(max = 1224)
        String externalId,

        OffsetDateTime credentialExpiresAt
    ) {
        @Override
        public String toString() {
            return "AwsAccountRequest[accountName="
                    + accountName
                    + ", authenticationType="
                    + authenticationType
                    + ", credentials=REDACTED]";
        }
}
