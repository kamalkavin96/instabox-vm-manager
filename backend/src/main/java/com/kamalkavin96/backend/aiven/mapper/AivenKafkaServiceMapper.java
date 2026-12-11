package com.kamalkavin96.backend.aiven.mapper;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity
        .AivenKafkaServiceEntity;

import com.kamalkavin96.backend.aiven.dto.client.response
        .AivenServiceListResponse.ServiceDetails;

import com.kamalkavin96.backend.aiven.security
        .AivenEncryptionService;

import com.kamalkavin96.backend.aiven.util.AivenComponentUtils;
import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;

import static com.kamalkavin96.backend.aiven.util.AivenJsonUtils.*;

import tools.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenKafkaServiceMapper {

    private final AivenServiceConnectionMapper connectionMapper;

    private final AivenEncryptionService encryptionService;

    public void update(
            AivenKafkaServiceEntity entity,
            String organizationId,
            String projectId,
            ServiceDetails dto
    ) {

        connectionMapper.update(
                entity,
                organizationId,
                projectId,
                dto
        );

        JsonNode metadata = dto.getMetadata();
        JsonNode config = dto.getUserConfig();
        JsonNode kafka = node(config, "kafka");

        JsonNode authentication = node(
                config,
                "kafka_authentication_methods"
        );

        // Metadata

        entity.setKafkaVersion(
                AivenServiceVersionUtils.resolve(dto)
        );

        entity.setKarapaceVersion(
                text(metadata, "karapace_version")
        );

        // Authentication configuration

        entity.setCertificateAuthenticationEnabled(
                bool(authentication, "certificate")
        );

        entity.setSaslAuthenticationEnabled(
                bool(authentication, "sasl")
        );

        entity.setKafkaAuthenticationMethods(
                connectionMapper.selected(
                        authentication,
                        "certificate",
                        "sasl"
                )
        );

        // Certificate authentication endpoint

        var certificate = AivenComponentUtils
                .findKafkaAuthentication(
                        dto.getComponents(),
                        "certificate"
                )
                .orElse(null);

        entity.setCertificateHost(
                certificate == null
                        ? null
                        : certificate.getHost()
        );

        entity.setCertificatePort(
                certificate == null
                        ? null
                        : certificate.getPort()
        );

        entity.setCertificateBootstrapServers(
                endpoint(
                        entity.getCertificateHost(),
                        entity.getCertificatePort()
                )
        );

        // SASL authentication endpoint

        var sasl = AivenComponentUtils
                .findKafkaAuthentication(
                        dto.getComponents(),
                        "sasl"
                )
                .orElse(null);

        entity.setSaslHost(
                sasl == null ? null : sasl.getHost()
        );

        entity.setSaslPort(
                sasl == null ? null : sasl.getPort()
        );

        entity.setSaslBootstrapServers(
                endpoint(
                        entity.getSaslHost(),
                        entity.getSaslPort()
                )
        );

        entity.setSaslUsername(entity.getUsername());

        if (sasl != null && entity.getEncryptedPassword() != null) {

            entity.setEncryptedSaslPassword(
                    entity.getEncryptedPassword()
            );
        }

        // Default Kafka endpoint

        entity.setBootstrapServers(
                endpoint(entity.getHost(), entity.getPort())
        );

        entity.setSecurityProtocol(
                certificate != null
                        ? "SSL"
                        : sasl != null
                                ? "SASL_SSL"
                                : null
        );

        // Additional components

        mapKafkaRest(entity, dto);

        mapSchemaRegistry(entity, dto);

        mapKafkaConnect(entity, dto);

        // Features

        entity.setKafkaConfigBackupsEnabled(
                connectionMapper.feature(
                        dto,
                        "kafka_config_backups_enabled"
                )
        );

        entity.setKafkaLagPredictorEnabled(
                connectionMapper.feature(
                        dto,
                        "kafka_lag_predictor"
                )
        );

        entity.setKafkaPoliciesEnabled(
                connectionMapper.feature(dto, "kafka_policies")
        );

        entity.setKafkaPlanConstraintsEnabled(
                connectionMapper.feature(
                        dto,
                        "kafka_plan_constraints"
                )
        );

        entity.setKafkaTopicInfoEnabled(
                connectionMapper.feature(dto, "kafka_topic_info")
        );

        entity.setKarapaceEnabled(
                connectionMapper.feature(dto, "karapace")
        );

        entity.setKarapaceJsonSchemaEnabled(
                connectionMapper.feature(
                        dto,
                        "karapace_json_schema"
                )
        );

        entity.setKarapaceRestEnabled(
                connectionMapper.feature(dto, "karapace_rest")
        );

        // Broker configuration

        entity.setDefaultPartitions(
                integer(kafka, "num_partitions")
        );

        entity.setNumPartitions(
                integer(kafka, "num_partitions")
        );

        entity.setDefaultReplicationFactor(
                integer(kafka, "default_replication_factor")
        );

        entity.setMinInsyncReplicas(
                integer(kafka, "min_insync_replicas")
        );

        entity.setLogRetentionHours(
                longValue(kafka, "log_retention_hours")
        );

        entity.setLogRetentionBytes(
                longValue(kafka, "log_retention_bytes")
        );

        entity.setMessageMaxBytes(
                integer(kafka, "message_max_bytes")
        );

        entity.setAutoCreateTopicsEnabled(
                bool(kafka, "auto_create_topics_enable")
        );

        entity.setDeleteTopicEnabled(
                bool(kafka, "delete_topic_enable")
        );

        entity.setCustomDomain(
                text(config, "custom_domain")
        );

        // Backup configuration

        entity.setBackupIntervalHours(
                connectionMapper.backupIntervalHours(dto)
        );

        entity.setBackupRetentionDays(
                connectionMapper.backupRetentionDays(dto)
        );

        // Topics and ACLs

        entity.setTopics(
                connectionMapper.safeJson(dto.getTopics())
        );

        entity.setAcl(
                connectionMapper.safeJson(dto.getAcl())
        );

        entity.setKafkaAcl(
                connectionMapper.safeJson(dto.getKafkaAcl())
        );

        entity.setSchemaRegistryAcl(
                connectionMapper.safeJson(dto.getSchemaRegistryAcl())
        );

        entity.setKafkaConfig(
                connectionMapper.selected(
                        kafka,
                        "num_partitions",
                        "default_replication_factor",
                        "min_insync_replicas",
                        "log_retention_hours",
                        "log_retention_bytes",
                        "message_max_bytes",
                        "auto_create_topics_enable",
                        "delete_topic_enable"
                )
        );
    }

    // =========================================================
    // KAFKA REST
    // =========================================================

    private void mapKafkaRest(
            AivenKafkaServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setKafkaRestEnabled(
                bool(dto.getUserConfig(), "kafka_rest")
        );

        var component = AivenComponentUtils.find(
                dto.getComponents(),
                "kafka_rest"
        ).orElse(null);

        entity.setKafkaRestHost(
                component == null ? null : component.getHost()
        );

        entity.setKafkaRestPort(
                component == null ? null : component.getPort()
        );

        entity.setKafkaRestUrl(
                httpsUrl(
                        entity.getKafkaRestHost(),
                        entity.getKafkaRestPort()
                )
        );

        JsonNode info = node(
                dto.getConnectionInfo(),
                "kafka_rest"
        );

        entity.setKafkaRestUsername(
                text(info, "username")
        );

        String password = text(info, "password");

        if (password != null) {

            entity.setEncryptedKafkaRestPassword(
                    encryptionService.encrypt(password)
            );
        }
    }

    // =========================================================
    // SCHEMA REGISTRY
    // =========================================================

    private void mapSchemaRegistry(
            AivenKafkaServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setSchemaRegistryEnabled(
                bool(dto.getUserConfig(), "schema_registry")
        );

        var component = AivenComponentUtils.find(
                dto.getComponents(),
                "schema_registry"
        ).orElse(null);

        entity.setSchemaRegistryHost(
                component == null ? null : component.getHost()
        );

        entity.setSchemaRegistryPort(
                component == null ? null : component.getPort()
        );

        entity.setSchemaRegistryUrl(
                httpsUrl(
                        entity.getSchemaRegistryHost(),
                        entity.getSchemaRegistryPort()
                )
        );

        JsonNode info = node(
                dto.getConnectionInfo(),
                "schema_registry"
        );

        entity.setSchemaRegistryUsername(
                text(info, "username")
        );

        String password = text(info, "password");

        if (password != null) {

            entity.setEncryptedSchemaRegistryPassword(
                    encryptionService.encrypt(password)
            );
        }
    }

    // =========================================================
    // KAFKA CONNECT
    // =========================================================

    private void mapKafkaConnect(
            AivenKafkaServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setKafkaConnectEnabled(
                bool(dto.getUserConfig(), "kafka_connect")
        );

        var component = AivenComponentUtils.find(
                dto.getComponents(),
                "kafka_connect"
        ).orElse(null);

        entity.setKafkaConnectHost(
                component == null ? null : component.getHost()
        );

        entity.setKafkaConnectPort(
                component == null ? null : component.getPort()
        );

        entity.setKafkaConnectUrl(
                httpsUrl(
                        entity.getKafkaConnectHost(),
                        entity.getKafkaConnectPort()
                )
        );

        JsonNode info = node(
                dto.getConnectionInfo(),
                "kafka_connect"
        );

        entity.setKafkaConnectUsername(
                text(info, "username")
        );

        String password = text(info, "password");

        if (password != null) {

            entity.setEncryptedKafkaConnectPassword(
                    encryptionService.encrypt(password)
            );
        }
    }

    // =========================================================
    // ENDPOINT HELPERS
    // =========================================================

    private String endpoint(String host, Integer port) {

        if (host == null || port == null) {
            return null;
        }

        return host + ":" + port;
    }

    private String httpsUrl(String host, Integer port) {

        String endpoint = endpoint(host, port);

        return endpoint == null
                ? null
                : "https://" + endpoint;
    }
}