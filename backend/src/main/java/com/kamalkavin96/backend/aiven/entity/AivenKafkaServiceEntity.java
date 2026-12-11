package com.kamalkavin96.backend.aiven.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

@Entity
@Table(name = "aiven_kafka_services", uniqueConstraints = {
        @UniqueConstraint(name = "uk_aiven_kafka_service", columnNames = { "project_id", "service_name" })
}, indexes = {
        @Index(name = "idx_aiven_kafka_org", columnList = "organization_id")
})
@Getter
@Setter
@NoArgsConstructor
public class AivenKafkaServiceEntity
        extends AivenServiceConnectionConfig {

    // Metadata

    private String kafkaVersion;

    private String karapaceVersion;

    // Kafka bootstrap servers

    @Column(columnDefinition = "TEXT")
    private String bootstrapServers;

    private String securityProtocol;

    // SSL certificate authentication

    private Boolean certificateAuthenticationEnabled;

    private String certificateHost;

    private Integer certificatePort;

    @Column(columnDefinition = "TEXT")
    private String certificateBootstrapServers;

    // SASL authentication

    private Boolean saslAuthenticationEnabled;

    private String saslHost;

    private Integer saslPort;

    private String saslMechanism;

    private String saslUsername;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedSaslPassword;

    @Column(columnDefinition = "TEXT")
    private String saslBootstrapServers;

    // Kafka REST API

    private Boolean kafkaRestEnabled;

    private String kafkaRestHost;

    private Integer kafkaRestPort;

    @Column(columnDefinition = "TEXT")
    private String kafkaRestUrl;

    private String kafkaRestUsername;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedKafkaRestPassword;

    // Schema Registry

    private Boolean schemaRegistryEnabled;

    private String schemaRegistryHost;

    private Integer schemaRegistryPort;

    @Column(columnDefinition = "TEXT")
    private String schemaRegistryUrl;

    private String schemaRegistryUsername;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedSchemaRegistryPassword;

    // Kafka Connect

    private Boolean kafkaConnectEnabled;

    private String kafkaConnectHost;

    private Integer kafkaConnectPort;

    @Column(columnDefinition = "TEXT")
    private String kafkaConnectUrl;

    private String kafkaConnectUsername;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedKafkaConnectPassword;

    // Features

    private Boolean kafkaConfigBackupsEnabled;

    private Boolean kafkaLagPredictorEnabled;

    private Boolean kafkaPoliciesEnabled;

    private Boolean kafkaPlanConstraintsEnabled;

    private Boolean kafkaTopicInfoEnabled;

    private Boolean karapaceEnabled;

    private Boolean karapaceJsonSchemaEnabled;

    private Boolean karapaceRestEnabled;

    // Broker configuration

    private Integer defaultPartitions;

    private Integer defaultReplicationFactor;

    private Integer minInsyncReplicas;

    private Long logRetentionHours;

    private Long logRetentionBytes;

    private Integer messageMaxBytes;

    private Integer numPartitions;

    private Boolean autoCreateTopicsEnabled;

    private Boolean deleteTopicEnabled;

    private String customDomain;

    // Backup configuration

    private Integer backupIntervalHours;

    private Integer backupRetentionDays;

    // Kafka topics

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode topics;

    // Kafka ACLs

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode acl;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode kafkaAcl;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode schemaRegistryAcl;

    // Consumer groups

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode consumerGroups;

    // Kafka configuration

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode kafkaConfig;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode kafkaAuthenticationMethods;

    // Kafka Connect configuration

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedKafkaConnectors;
}