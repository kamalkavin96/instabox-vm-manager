package com.kamalkavin96.backend.aiven.util.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConnectionResponse;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConnectionConfigResponse;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenKafkaConnectionConfigGenerator {

    /**
     * Generate configurations for all supported endpoints.
     */
    public AivenKafkaConnectionConfigResponse generate(
            AivenKafkaConnectionResponse connection) {

        var configurations = connection.endpoints()

                .stream()

                .map(this::generateConfiguration)

                .toList();

        return new AivenKafkaConnectionConfigResponse(

                connection.serviceId(),

                connection.serviceName(),

                configurations,

                false,

                Instant.now());
    }

    private AivenKafkaConnectionConfigResponse.ClientConfiguration generateConfiguration(
            AivenKafkaConnectionResponse.ConnectionEndpoint endpoint) {

        String properties = switch (endpoint.securityProtocol()) {

            case "SSL" -> generateSslProperties(endpoint);

            case "SASL_SSL" -> generateSaslProperties(endpoint);

            default -> throw new IllegalArgumentException(
                    "Unsupported Kafka security protocol");
        };

        String springBootYaml = switch (endpoint.securityProtocol()) {

            case "SSL" -> generateSslYaml(endpoint);

            case "SASL_SSL" -> generateSaslYaml(endpoint);

            default -> throw new IllegalArgumentException(
                    "Unsupported Kafka security protocol");
        };

        return new AivenKafkaConnectionConfigResponse.ClientConfiguration(

                endpoint.authenticationMethod(),

                endpoint.bootstrapServers(),

                endpoint.route(),

                springBootYaml,

                properties,

                properties);
    }

    /**
     * SSL configuration using PKCS12 certificate stores.
     */
    private String generateSslProperties(
            AivenKafkaConnectionResponse.ConnectionEndpoint endpoint) {

        return """
                bootstrap.servers=%s
                security.protocol=SSL

                ssl.truststore.type=PKCS12
                ssl.truststore.location=/path/to/truststore.p12
                ssl.truststore.password=REPLACE_ME

                ssl.keystore.type=PKCS12
                ssl.keystore.location=/path/to/keystore.p12
                ssl.keystore.password=REPLACE_ME
                ssl.key.password=REPLACE_ME

                ssl.endpoint.identification.algorithm=https
                """.formatted(endpoint.bootstrapServers());
    }

    /**
     * SASL configuration template using SCRAM-SHA-256.
     */
    private String generateSaslProperties(
            AivenKafkaConnectionResponse.ConnectionEndpoint endpoint) {

        return """
                bootstrap.servers=%s
                security.protocol=SASL_SSL

                sasl.mechanism=SCRAM-SHA-256
                sasl.jaas.config=org.apache.kafka.common.security.scram.ScramLoginModule required username="REPLACE_ME" password="REPLACE_ME";

                ssl.truststore.type=PKCS12
                ssl.truststore.location=/path/to/truststore.p12
                ssl.truststore.password=REPLACE_ME

                ssl.endpoint.identification.algorithm=https
                """
                .formatted(endpoint.bootstrapServers());
    }

    /**
     * Spring Boot SSL configuration.
     */
    private String generateSslYaml(
            AivenKafkaConnectionResponse.ConnectionEndpoint endpoint) {

        return """
                spring:
                  kafka:
                    bootstrap-servers: "%s"

                    properties:
                      security.protocol: SSL

                      ssl.truststore.type: PKCS12
                      ssl.truststore.location: "${KAFKA_TRUSTSTORE_PATH}"
                      ssl.truststore.password: "${KAFKA_TRUSTSTORE_PASSWORD}"

                      ssl.keystore.type: PKCS12
                      ssl.keystore.location: "${KAFKA_KEYSTORE_PATH}"
                      ssl.keystore.password: "${KAFKA_KEYSTORE_PASSWORD}"
                      ssl.key.password: "${KAFKA_KEY_PASSWORD}"

                      ssl.endpoint.identification.algorithm: https
                """.formatted(endpoint.bootstrapServers());
    }

    /**
     * Spring Boot SASL configuration.
     */
    private String generateSaslYaml(
            AivenKafkaConnectionResponse.ConnectionEndpoint endpoint) {

        return """
                spring:
                  kafka:
                    bootstrap-servers: "%s"

                    properties:
                      security.protocol: SASL_SSL
                      sasl.mechanism: "${KAFKA_SASL_MECHANISM:SCRAM-SHA-256}"

                      sasl.jaas.config: >-
                        org.apache.kafka.common.security.scram.ScramLoginModule
                        required
                        username="${KAFKA_USERNAME}"
                        password="${KAFKA_PASSWORD}";

                      ssl.truststore.type: PKCS12
                      ssl.truststore.location: "${KAFKA_TRUSTSTORE_PATH}"
                      ssl.truststore.password: "${KAFKA_TRUSTSTORE_PASSWORD}"

                      ssl.endpoint.identification.algorithm: https
                """.formatted(endpoint.bootstrapServers());
    }
}