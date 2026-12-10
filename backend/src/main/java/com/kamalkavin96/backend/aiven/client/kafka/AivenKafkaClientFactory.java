package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaAuthenticationRequest;

import com.kamalkavin96.backend.aiven.properties.AivenKafkaExplorerProperties;

import lombok.RequiredArgsConstructor;

import org.apache.kafka.clients.CommonClientConfigs;

import org.apache.kafka.clients.admin.Admin;

import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.KafkaConsumer;

import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerConfig;

import org.apache.kafka.common.config.SaslConfigs;
import org.apache.kafka.common.config.SslConfigs;

import org.apache.kafka.common.serialization.ByteArrayDeserializer;
import org.apache.kafka.common.serialization.ByteArraySerializer;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class AivenKafkaClientFactory {

    private final AivenKafkaExplorerProperties properties;

    public KafkaProducer<byte[], byte[]> createProducer(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaAuthenticationRequest authentication) {

        Map<String, Object> config = baseConfig(
                bootstrapServers,
                caCertificate,
                authentication);

        config.put(
                ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG,
                ByteArraySerializer.class);

        config.put(
                ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG,
                ByteArraySerializer.class);

        config.put(ProducerConfig.ACKS_CONFIG, "all");

        config.put(
                ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG,
                true);

        config.put(
                ProducerConfig.MAX_BLOCK_MS_CONFIG,
                properties.getTimeoutMs());

        config.put(
                ProducerConfig.DELIVERY_TIMEOUT_MS_CONFIG,
                properties.getTimeoutMs());

        config.put(
                ProducerConfig.REQUEST_TIMEOUT_MS_CONFIG,
                properties.getTimeoutMs());

        config.put(ProducerConfig.LINGER_MS_CONFIG, 0);

        config.put(
                ProducerConfig.MAX_REQUEST_SIZE_CONFIG,
                properties.getMaxMessageBytes() + 131072);

        return new KafkaProducer<>(config);
    }

    public KafkaConsumer<byte[], byte[]> createConsumer(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaAuthenticationRequest authentication,
            int limit) {

        Map<String, Object> config = baseConfig(
                bootstrapServers,
                caCertificate,
                authentication);

        config.put(
                ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG,
                ByteArrayDeserializer.class);

        config.put(
                ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG,
                ByteArrayDeserializer.class);

        config.put(
                ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG,
                false);

        config.put(
                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG,
                "none");

        config.put(
                ConsumerConfig.ISOLATION_LEVEL_CONFIG,
                "read_committed");

        config.put(
                ConsumerConfig.MAX_POLL_RECORDS_CONFIG,
                limit);

        config.put(
                ConsumerConfig.MAX_PARTITION_FETCH_BYTES_CONFIG,
                properties.getMaxMessageBytes());

        config.put(
                ConsumerConfig.FETCH_MAX_BYTES_CONFIG,
                properties.getMaxMessageBytes());

        return new KafkaConsumer<>(config);
    }

    public Admin createAdmin(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaAuthenticationRequest authentication) {

        return Admin.create(
                baseConfig(
                        bootstrapServers,
                        caCertificate,
                        authentication));
    }

    private Map<String, Object> baseConfig(
            String bootstrapServers,
            String caCertificate,
            AivenKafkaAuthenticationRequest authentication) {

        Map<String, Object> config = new HashMap<>();

        config.put(
                CommonClientConfigs.BOOTSTRAP_SERVERS_CONFIG,
                bootstrapServers);

        config.put(
                CommonClientConfigs.CLIENT_ID_CONFIG,
                "aiven-explorer-" + UUID.randomUUID());

        config.put(
                CommonClientConfigs.SECURITY_PROTOCOL_CONFIG,
                authentication.securityProtocol());

        config.put(
                CommonClientConfigs.REQUEST_TIMEOUT_MS_CONFIG,
                properties.getTimeoutMs());

        config.put(
                CommonClientConfigs.DEFAULT_API_TIMEOUT_MS_CONFIG,
                properties.getTimeoutMs());

        config.put(
                SslConfigs.SSL_TRUSTSTORE_TYPE_CONFIG,
                "PEM");

        config.put(
                SslConfigs.SSL_TRUSTSTORE_CERTIFICATES_CONFIG,
                caCertificate);

        config.put(
                SslConfigs.SSL_ENDPOINT_IDENTIFICATION_ALGORITHM_CONFIG,
                "https");

        switch (authentication.securityProtocol()) {

            case "SSL" -> configureSsl(
                    config,
                    authentication);

            case "SASL_SSL" -> configureSasl(
                    config,
                    authentication);

            default -> throw badRequest(
                    "Unsupported Kafka security protocol");
        }

        return config;
    }

    private void configureSsl(
            Map<String, Object> config,
            AivenKafkaAuthenticationRequest authentication) {

        requireValue(
                authentication.clientCertificate(),
                "Client certificate is required");

        requireValue(
                authentication.clientPrivateKey(),
                "Client private key is required");

        config.put(
                SslConfigs.SSL_KEYSTORE_TYPE_CONFIG,
                "PEM");

        config.put(
                SslConfigs.SSL_KEYSTORE_CERTIFICATE_CHAIN_CONFIG,
                authentication.clientCertificate());

        config.put(
                SslConfigs.SSL_KEYSTORE_KEY_CONFIG,
                authentication.clientPrivateKey());
    }

    private void configureSasl(
            Map<String, Object> config,
            AivenKafkaAuthenticationRequest authentication) {

        requireValue(
                authentication.username(),
                "Kafka username is required");

        requireValue(
                authentication.password(),
                "Kafka password is required");

        String mechanism = authentication.saslMechanism() == null

                ? "SCRAM-SHA-256"

                : authentication.saslMechanism();

        String loginModule = switch (mechanism) {

            case "SCRAM-SHA-256", "SCRAM-SHA-512" ->
                "org.apache.kafka.common.security.scram.ScramLoginModule";

            case "PLAIN" ->
                "org.apache.kafka.common.security.plain.PlainLoginModule";

            default -> throw badRequest(
                    "Unsupported SASL mechanism");
        };

        String jaasConfig = "%s required username=\"%s\" password=\"%s\";"
                .formatted(
                        loginModule,
                        escape(authentication.username()),
                        escape(authentication.password()));

        config.put(
                SaslConfigs.SASL_MECHANISM,
                mechanism);

        config.put(
                SaslConfigs.SASL_JAAS_CONFIG,
                jaasConfig);
    }

    private String escape(String value) {

        if (value.chars().anyMatch(Character::isISOControl)) {

            throw badRequest(
                    "Invalid authentication credential");
        }

        return value

                .replace("\\", "\\\\")

                .replace("\"", "\\\"");
    }

    private void requireValue(
            String value,
            String message) {

        if (value == null || value.isBlank()) {

            throw badRequest(message);
        }
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message);
    }
}