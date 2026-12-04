package com.kamalkavin96.backend.config;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.kafka.autoconfigure.DefaultKafkaConsumerFactoryCustomizer;
import org.springframework.boot.kafka.autoconfigure.DefaultKafkaProducerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;

@Configuration
public class KafkaSslTruststoreConfig {

    @Value("${app.kafka.cert-classpath:cert/ca.pem}")
    private String certClasspath;

    @Bean
    public DefaultKafkaProducerFactoryCustomizer kafkaProducerSslCustomizer() throws IOException {
        String pemPath = resolvePemFilePath();
        return factory -> factory.updateConfigs(
                Map.of("ssl.truststore.location", pemPath)
        );
    }

    @Bean
    public DefaultKafkaConsumerFactoryCustomizer kafkaConsumerSslCustomizer() throws IOException {
        String pemPath = resolvePemFilePath();
        return factory -> factory.updateConfigs(
                Map.of("ssl.truststore.location", pemPath)
        );
    }

    private String resolvePemFilePath() throws IOException {
        Resource resource = new ClassPathResource(certClasspath);
        if (!resource.exists()) {
            throw new IllegalStateException("Kafka CA certificate not found on classpath: " + certClasspath);
        }

        try {
            return resource.getFile().getAbsolutePath();
        } catch (IOException ignored) {
            Path tempFile = Files.createTempFile("aiven-kafka-ca-", ".pem");
            tempFile.toFile().deleteOnExit();
            try (InputStream in = resource.getInputStream()) {
                Files.copy(in, tempFile, StandardCopyOption.REPLACE_EXISTING);
            }
            return tempFile.toAbsolutePath().toString();
        }
    }
}