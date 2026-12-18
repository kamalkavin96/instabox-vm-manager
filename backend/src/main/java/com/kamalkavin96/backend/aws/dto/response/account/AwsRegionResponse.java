package com.kamalkavin96.backend.aws.dto.response.account;

public record AwsRegionResponse(

        String regionName,
        String endpoint,
        String optInStatus
    ) {}
