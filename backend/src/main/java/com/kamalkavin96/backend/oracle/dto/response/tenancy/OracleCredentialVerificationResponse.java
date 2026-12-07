package com.kamalkavin96.backend.oracle.dto.response.tenancy;

import java.time.OffsetDateTime;

public record OracleCredentialVerificationResponse(

        boolean verified,

        String tenancyId,

        String tenancyName,

        String region,

        String message,

        OffsetDateTime verifiedAt

) {
}