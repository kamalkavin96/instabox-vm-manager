package com.kamalkavin96.backend.huggingface.dto.response.account;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.OffsetDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceAccountResponseDto(

        String type,
        String id,
        String name,
        String fullname,
        String email,
        Boolean emailVerified,
        Boolean canPay,
        String billingMode,
        Long periodEnd,
        Boolean isPro,
        String avatarUrl,
        List<Organization> orgs,
        Auth auth
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Organization(

                String type,
                String id,
                String name,
                String fullname,
                String email,
                Boolean canPay,
                Boolean spendLimitReached,
                String billingMode,
                Long periodEnd,
                String avatarUrl,
                String roleInOrg
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Auth(

                String type,
                AccessToken accessToken
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record AccessToken(

                String displayName,
                String role,
                OffsetDateTime createdAt
            ) {}
}
