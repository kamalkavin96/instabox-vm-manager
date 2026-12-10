package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaUserDto(

        String username,

        String type,

        @JsonProperty("password_encryption_type")
        String passwordEncryptionType,

        @JsonProperty("password_updated_time")
        Instant passwordUpdatedTime,

        @JsonProperty("expiring_cert_not_valid_after_time")
        Instant expiringCertificateNotValidAfterTime

) {
}