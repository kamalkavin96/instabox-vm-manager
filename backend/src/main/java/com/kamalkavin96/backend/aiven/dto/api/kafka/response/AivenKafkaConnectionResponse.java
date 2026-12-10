package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import java.time.Instant;
import java.util.List;

public record AivenKafkaConnectionResponse(

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceVersion,

        String state,

        List<ConnectionEndpoint> endpoints,

        boolean sslAvailable,

        boolean saslAvailable,

        boolean secretsIncluded,

        Instant fetchedAt

) {

    public record ConnectionEndpoint(

            String host,

            Integer port,

            String bootstrapServers,

            String authenticationMethod,

            String securityProtocol,

            String route,

            String usage

    ) {
    }
}