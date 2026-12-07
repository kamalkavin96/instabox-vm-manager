package com.kamalkavin96.backend.aws.dto.request.dynamodb;

import jakarta.validation.constraints.*;

import java.util.Map;

public record AwsDynamoDbCreateTableRequest(

        @NotBlank
        @Pattern(regexp = "[a-zA-Z0-9_.-]{3,255}")
        String tableName,

        @NotBlank
        String partitionKey,

        @NotBlank
        @Pattern(regexp = "S|N|B")
        String partitionKeyType,

        String sortKey,

        @Pattern(regexp = "S|N|B")
        String sortKeyType,

        @NotBlank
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
        String streamViewType,

        Map<String, String> tags

) {
}