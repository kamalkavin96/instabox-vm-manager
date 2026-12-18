package com.kamalkavin96.backend.aws.dto.request.dynamodb;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record AwsDynamoDbUpdateTableRequest(

        @Pattern(regexp = "PAY_PER_REQUEST|PROVISIONED")
        String billingMode,

        @Positive
        Long readCapacityUnits,

        @Positive
        Long writeCapacityUnits,

        @Pattern(regexp = "STANDARD|STANDARD_INFREQUENT_ACCESS")
        String tableClass,

        Boolean deletionProtectionEnabled,
        Boolean streamEnabled,
        @Pattern(regexp = "KEYS_ONLY|NEW_IMAGE|OLD_IMAGE|NEW_AND_OLD_IMAGES")
        String streamViewType
    ) {}
