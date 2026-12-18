package com.kamalkavin96.backend.aws.dto.response.account;

public record AwsIdentityResponse(

        String accountNumber,
        String arn,
        String userId
    ) {}
