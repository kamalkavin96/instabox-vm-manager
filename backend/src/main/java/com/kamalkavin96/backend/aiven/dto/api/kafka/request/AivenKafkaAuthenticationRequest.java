package com.kamalkavin96.backend.aiven.dto.api.kafka.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AivenKafkaAuthenticationRequest(

        @NotBlank @Pattern(regexp = "SSL|SASL_SSL") String securityProtocol,

        @Pattern(regexp = "SCRAM-SHA-256|SCRAM-SHA-512|PLAIN") String saslMechanism,

        @Size(max = 256) String username,

        @Size(max = 4096) String password,

        @Size(max = 65536) String clientCertificate,

        @Size(max = 65536) String clientPrivateKey

) {

    @Override
    public String toString() {

        return "AivenKafkaAuthenticationRequest[REDACTED]";
    }
}