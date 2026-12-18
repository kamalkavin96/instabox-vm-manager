package com.kamalkavin96.backend.aiven.dto.client.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AivenServiceListResponse {
    private List<ServiceDetails> services;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ServiceDetails {
        @JsonProperty("service_name")
        private String serviceName;

        @JsonProperty("service_type")
        private String serviceType;

        @JsonProperty("service_type_description")
        private String serviceTypeDescription;

        private String state;
        private String plan;

        @JsonProperty("plan_price_usd")
        private BigDecimal planPriceUsd;

        @JsonProperty("cloud_name")
        private String cloudName;

        @JsonProperty("cloud_description")
        private String cloudDescription;

        @JsonProperty("cmk_id")
        private String cmkId;

        @JsonProperty("project_vpc_id")
        private String projectVpcId;

        @JsonProperty("node_count")
        private Integer nodeCount;

        @JsonProperty("node_cpu_count")
        private Integer nodeCpuCount;

        @JsonProperty("node_memory_mb")
        private Integer nodeMemoryMb;

        @JsonProperty("disk_space_mb")
        private Long diskSpaceMb;

        @JsonProperty("is_cluster_plan")
        private Boolean clusterPlan;

        @JsonProperty("termination_protection")
        private Boolean terminationProtection;

        @JsonProperty("create_time")
        private Instant createTime;

        @JsonProperty("update_time")
        private Instant updateTime;

        @JsonProperty("first_use_time")
        private Instant firstUseTime;

        @JsonProperty("group_list")
        private List<String> groupList;

        @JsonProperty("tech_emails")
        private List<String> techEmails;

        private Map<String, String> tags;
        private Map<String, Boolean> features;
        private JsonNode metadata;

        @JsonProperty(
            value = "user_config",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private JsonNode userConfig;

        @JsonProperty("server_group")
        private ServerGroup serverGroup;

        private Maintenance maintenance;
        private List<Backup> backups;
        private List<Component> components;

        @JsonProperty("node_states")
        private List<NodeState> nodeStates;

        @JsonProperty("service_integrations")
        private JsonNode serviceIntegrations;

        @JsonProperty("service_notifications")
        private JsonNode serviceNotifications;

        // Common service users - without passwords or keys
        private List<ServiceUser> users;
        // PostgreSQL and MySQL
        private List<String> databases;

        // PostgreSQL
        @JsonProperty("connection_pools")
        private JsonNode connectionPools;

        // Kafka
        private List<KafkaAcl> acl;

        @JsonProperty("kafka_acl")
        private JsonNode kafkaAcl;

        @JsonProperty("schema_registry_acl")
        private JsonNode schemaRegistryAcl;

        private List<KafkaTopic> topics;

        @JsonProperty(
            value = "service_uri",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private String serviceUri;

        @JsonProperty(
            value = "service_uri_params",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private JsonNode serviceUriParams;

        @JsonProperty(
            value = "connection_info",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private JsonNode connectionInfo;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Backup {
        @JsonProperty("backup_name")
        private String backupName;

        @JsonProperty("backup_time")
        private Instant backupTime;

        @JsonProperty("data_size")
        private Long dataSize;

        private Boolean incremental;

        @JsonProperty("additional_regions")
        private List<String> additionalRegions;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Component {
        private String component;
        private String host;
        private Integer port;
        private String route;
        private String usage;
        private Boolean ssl;

        @JsonProperty("privatelink_connection_id")
        private String privatelinkConnectionId;

        @JsonProperty("kafka_authentication_method")
        private String kafkaAuthenticationMethod;

        @JsonProperty("kafka_ssl_ca")
        private String kafkaSslCa;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class NodeState {
        private String name;
        private String state;
        private String role;

        @JsonProperty("availability_zone")
        private String availabilityZone;

        @JsonProperty("progress_updates")
        private JsonNode progressUpdates;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ServerGroup {
        private Boolean enabled;
        private String type;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Maintenance {
        private String dow;
        private Boolean enabled;
        private LocalTime time;
        private List<MaintenanceUpdate> updates;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class MaintenanceUpdate {
        private Instant deadline;
        private String description;
        private String impact;

        @JsonProperty("documentation_link")
        private String documentationLink;

        @JsonProperty("impact_portable_text")
        private JsonNode impactPortableText;

        @JsonProperty("start_after")
        private Instant startAfter;

        @JsonProperty("start_at")
        private Instant startAt;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ServiceUser {
        private String username;
        private String type;
        private String authentication;

        @JsonProperty("password_updated_time")
        private Instant passwordUpdatedTime;

        @JsonProperty("password_encryption_type")
        private String passwordEncryptionType;

        @JsonProperty("access_cert_not_valid_after_time")
        private Instant accessCertNotValidAfterTime;

        @JsonProperty("access_control")
        private JsonNode accessControl;

        @JsonProperty(
            value = "password",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private String password;

        @JsonProperty(
            value = "access_key",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private String accessKey;

        @JsonProperty(
            value = "access_cert",
            access = JsonProperty.Access.WRITE_ONLY
        )
        @lombok.ToString.Exclude
        private String accessCert;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class KafkaAcl {
        private String id;
        private String permission;
        private String topic;
        private String username;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class KafkaTopic {
        @JsonProperty("topic_name")
        private String topicName;

        @JsonProperty("cleanup_policy")
        private String cleanupPolicy;

        @JsonProperty("min_insync_replicas")
        private Integer minInsyncReplicas;

        private Integer partitions;
        private Integer replication;

        @JsonProperty("retention_bytes")
        private Long retentionBytes;

        @JsonProperty("retention_hours")
        private Long retentionHours;

        private String state;
    }
}
