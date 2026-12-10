package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import java.time.Instant;
import java.util.List;

public record AivenKafkaConnectionConfigResponse(

        Long serviceId,

        String serviceName,

        List<ClientConfiguration> configurations,

        boolean secretsIncluded,

        Instant generatedAt

) {

    public record ClientConfiguration(

            String authenticationMethod,

            String bootstrapServers,

            String route,

            String springBootYaml,

            String javaProperties,

            String kafkaCliProperties

    ) {
    }
}