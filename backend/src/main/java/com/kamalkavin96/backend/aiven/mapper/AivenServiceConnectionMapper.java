package com.kamalkavin96.backend.aiven.mapper;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity.AivenServiceConnectionConfig;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceDetails;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceUser;

import com.kamalkavin96.backend.aiven.security.AivenEncryptionService;

import com.kamalkavin96.backend.aiven.util.AivenComponentUtils;
import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;
import com.kamalkavin96.backend.aiven.util.AivenSecretJsonUtils;
import com.kamalkavin96.backend.aiven.util.AivenJsonUtils;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenServiceConnectionMapper {

    private final ObjectMapper objectMapper;

    private final AivenEncryptionService encryptionService;

    public void update(
            AivenServiceConnectionConfig entity,
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        mapIdentification(
                entity,
                organizationId,
                projectId,
                dto);

        mapConnection(entity, dto);

        mapCredentials(entity, dto);

        mapConfiguration(entity, dto);

        mapTimestamps(entity, dto);
    }

    // =========================================================
    // IDENTIFICATION
    // =========================================================

    private void mapIdentification(
            AivenServiceConnectionConfig entity,
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        entity.setOrganizationId(organizationId);
        entity.setProjectId(projectId);
        entity.setServiceName(dto.getServiceName());

        entity.setServiceType(dto.getServiceType());
        entity.setServiceVersion(
                AivenServiceVersionUtils.resolve(dto));

        entity.setState(dto.getState());
        entity.setPlan(dto.getPlan());
        entity.setCloudName(dto.getCloudName());
    }

    // =========================================================
    // CONNECTION
    // =========================================================

    private void mapConnection(
            AivenServiceConnectionConfig entity,
            ServiceDetails dto) {

        AivenComponentUtils.findPrimary(dto)
                .ifPresentOrElse(

                        component -> {

                            entity.setHost(component.getHost());
                            entity.setPort(component.getPort());
                            entity.setSslEnabled(component.getSsl());
                        },

                        () -> {

                            entity.setHost(null);
                            entity.setPort(null);
                            entity.setSslEnabled(null);
                        });

        JsonNode params = dto.getServiceUriParams();

        entity.setSslMode(
                AivenJsonUtils.text(params, "sslmode"));

        Boolean valkeySsl = AivenJsonUtils.bool(
                dto.getUserConfig(),
                "valkey_ssl");

        if (valkeySsl != null) {
            entity.setSslEnabled(valkeySsl);
        }
    }

    // =========================================================
    // CREDENTIALS
    // =========================================================

    private void mapCredentials(
            AivenServiceConnectionConfig entity,
            ServiceDetails dto) {

        JsonNode params = dto.getServiceUriParams();

        Optional<ServiceUser> primaryUser = findPrimaryUser(dto);

        String username = AivenJsonUtils.text(
                params,
                "user");

        if (username == null) {

            username = primaryUser
                    .map(ServiceUser::getUsername)
                    .orElse(null);
        }

        entity.setUsername(username);

        String password = AivenJsonUtils.text(
                params,
                "password");

        if (password == null) {

            password = primaryUser
                    .map(ServiceUser::getPassword)
                    .orElse(null);
        }

        if (password != null) {

            entity.setEncryptedPassword(
                    encryptionService.encrypt(password));
        }

        if (dto.getServiceUri() != null) {

            entity.setEncryptedServiceUri(
                    encryptionService.encrypt(dto.getServiceUri()));
        }

        if (dto.getConnectionInfo() != null) {

            entity.setEncryptedConnectionInfo(
                    encryptJson(dto.getConnectionInfo()));
        }

        if (params != null) {

            entity.setEncryptedServiceUriParams(
                    encryptJson(params));
        }

        primaryUser.ifPresent(user -> {

            if (user.getAccessCert() != null) {

                entity.setClientCertificate(
                        user.getAccessCert());
            }

            if (user.getAccessKey() != null) {

                entity.setEncryptedClientPrivateKey(
                        encryptionService.encrypt(
                                user.getAccessKey()));
            }

            if (user.getAccessCertNotValidAfterTime() != null) {

                entity.setCertificateExpiresAt(
                        user.getAccessCertNotValidAfterTime());
            }
        });

        if (dto.getUsers() != null) {

            entity.setEncryptedUsers(
                    encryptJson(buildUsersJson(dto.getUsers())));
        }

        entity.setEncryptedRawServiceDetails(
                encryptJson(buildServiceSnapshot(dto)));
    }

    // =========================================================
    // PRIMARY USER
    // =========================================================

    private Optional<ServiceUser> findPrimaryUser(
            ServiceDetails dto) {

        if (dto.getUsers() == null) {
            return Optional.empty();
        }

        String username = AivenJsonUtils.text(
                dto.getServiceUriParams(),
                "user");

        if (username != null) {

            return dto.getUsers()
                    .stream()
                    .filter(Objects::nonNull)
                    .filter(user -> username.equals(user.getUsername()))
                    .findFirst();
        }

        return dto.getUsers()
                .stream()
                .filter(Objects::nonNull)
                .filter(user -> "avnadmin".equals(user.getUsername()))
                .findFirst();
    }

    // =========================================================
    // USERS INCLUDING WRITE-ONLY CREDENTIALS
    // =========================================================

    private JsonNode buildUsersJson(
            List<ServiceUser> users) {

        var result = objectMapper.createArrayNode();

        for (ServiceUser user : users) {

            if (user == null) {
                continue;
            }

            ObjectNode node = objectMapper.valueToTree(user);

            node.put("password", user.getPassword());
            node.put("access_key", user.getAccessKey());
            node.put("access_cert", user.getAccessCert());

            result.add(node);
        }

        return result;
    }

    // =========================================================
    // SECRET-INCLUSIVE SERVICE SNAPSHOT
    // =========================================================

    private JsonNode buildServiceSnapshot(
            ServiceDetails dto) {

        ObjectNode snapshot = objectMapper.valueToTree(dto);

        snapshot.put("service_uri", dto.getServiceUri());

        snapshot.set(
                "service_uri_params",
                dto.getServiceUriParams());

        snapshot.set(
                "connection_info",
                dto.getConnectionInfo());

        snapshot.set(
                "user_config",
                dto.getUserConfig());

        if (dto.getUsers() != null) {

            snapshot.set(
                    "users",
                    buildUsersJson(dto.getUsers()));
        }

        return snapshot;
    }

    // =========================================================
    // COMMON CONFIGURATION
    // =========================================================

    private void mapConfiguration(
            AivenServiceConnectionConfig entity,
            ServiceDetails dto) {

        entity.setUserConfig(
                selected(
                        dto.getUserConfig(),
                        "backup_hour",
                        "backup_minute",
                        "backup_interval_hours",
                        "backup_retention_days",
                        "pg_version",
                        "mysql_version",
                        "kafka_version",
                        "opensearch_version",
                        "valkey_version",
                        "valkey_ssl",
                        "enable_ha_replica_dns",
                        "pg_stat_monitor_enable",
                        "kafka_rest",
                        "schema_registry",
                        "kafka_connect"));

        entity.setMetadata(
                selected(
                        dto.getMetadata(),
                        "pg_version",
                        "mysql_version",
                        "kafka_version",
                        "karapace_version",
                        "opensearch_version",
                        "valkey_version",
                        "max_connections",
                        "plan_type",
                        "write_block_threshold_exceeded"));

        entity.setFeatures(safeJson(dto.getFeatures()));

        entity.setComponents(safeJson(dto.getComponents()));

        entity.setIpFilter(
                safeJson(
                        AivenJsonUtils.node(
                                dto.getUserConfig(),
                                "ip_filter")));

        entity.setNodeStates(safeJson(dto.getNodeStates()));

        entity.setBackups(safeJson(dto.getBackups()));

        entity.setMaintenance(safeJson(dto.getMaintenance()));

        // Arbitrary integration and notification payloads
        // remain in the encrypted snapshot.

        entity.setServiceIntegrations(null);

        entity.setServiceNotifications(null);

        entity.setTags(safeJson(dto.getTags()));

        entity.setServerGroup(safeJson(dto.getServerGroup()));

        entity.setGroupList(safeJson(dto.getGroupList()));

        entity.setTechEmails(safeJson(dto.getTechEmails()));
    }

    // =========================================================
    // BACKUP CONFIGURATION
    // =========================================================

    public Integer backupHour(ServiceDetails dto) {

        return AivenJsonUtils.integer(
                dto.getUserConfig(),
                "backup_hour");
    }

    public Integer backupMinute(ServiceDetails dto) {

        return AivenJsonUtils.integer(
                dto.getUserConfig(),
                "backup_minute");
    }

    public Integer backupIntervalHours(ServiceDetails dto) {

        return AivenJsonUtils.integer(
                dto.getUserConfig(),
                "backup_interval_hours");
    }

    public Integer backupRetentionDays(ServiceDetails dto) {

        return AivenJsonUtils.integer(
                dto.getUserConfig(),
                "backup_retention_days");
    }

    // =========================================================
    // FEATURES
    // =========================================================

    public Boolean feature(
            ServiceDetails dto,
            String key) {

        return dto.getFeatures() == null
                ? null
                : dto.getFeatures().get(key);
    }

    // =========================================================
    // JSON HELPERS
    // =========================================================

    public JsonNode safeJson(Object value) {

        if (value == null) {
            return null;
        }

        JsonNode node = objectMapper.valueToTree(value);

        return AivenSecretJsonUtils.sanitize(node);
    }

    public JsonNode selected(
            JsonNode source,
            String... keys) {

        if (source == null || source.isNull()) {
            return null;
        }

        ObjectNode result = objectMapper.createObjectNode();

        for (String key : keys) {

            JsonNode value = source.get(key);

            if (value != null
                    && (value.isValueNode() || value.isNull())) {

                result.set(
                        key,
                        AivenSecretJsonUtils.sanitize(value));
            }
        }

        return result;
    }

    public String encryptJson(Object value) {

        if (value == null) {
            return null;
        }

        return encryptionService.encrypt(
                objectMapper.writeValueAsString(value));
    }

    // =========================================================
    // TIMESTAMPS
    // =========================================================

    private void mapTimestamps(
            AivenServiceConnectionConfig entity,
            ServiceDetails dto) {

        entity.setCreateTime(dto.getCreateTime());
        entity.setUpdateTime(dto.getUpdateTime());
        entity.setFirstUseTime(dto.getFirstUseTime());
        entity.setSyncedAt(Instant.now());
    }
}