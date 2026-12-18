package com.kamalkavin96.backend.huggingface.dto.response.account;

import java.time.OffsetDateTime;

public record HuggingFaceAccountResponse(

        Long id,
        String accountId,
        String name,
        String fullname,
        String email,
        String avatarUrl,
        Boolean emailVerified,
        Boolean isPro,
        Boolean canPay,
        String billingMode,
        String tokenDisplayName,
        String tokenRole,
        OffsetDateTime syncedAt
    ) {}
