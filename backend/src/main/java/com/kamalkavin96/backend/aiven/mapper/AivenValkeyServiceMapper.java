package com.kamalkavin96.backend.aiven.mapper;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity.AivenValkeyServiceEntity;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceDetails;

import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;

import static com.kamalkavin96.backend.aiven.util.AivenJsonUtils.*;

import tools.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenValkeyServiceMapper {

    private final AivenServiceConnectionMapper connectionMapper;

    public void update(
            AivenValkeyServiceEntity entity,
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        connectionMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        JsonNode config = dto.getUserConfig();

        // Metadata

        entity.setValkeyVersion(
                AivenServiceVersionUtils.resolve(dto));

        // Features

        entity.setAclEnabled(
                connectionMapper.feature(dto, "valkey_acls"));

        entity.setLetsencryptEnabled(
                connectionMapper.feature(dto, "letsencrypt"));

        entity.setClusterEnabled(
                bool(config, "valkey_cluster_enabled"));

        // SSL configuration

        Boolean sslEnabled = bool(
                config,
                "valkey_ssl");

        if (sslEnabled != null) {
            entity.setSslEnabled(sslEnabled);
        }

        // Memory configuration

        entity.setMaxmemory(
                longValue(config, "valkey_maxmemory"));

        entity.setMaxmemoryPolicy(
                text(config, "valkey_maxmemory_policy"));

        entity.setLfuDecayTime(
                integer(config, "valkey_lfu_decay_time"));

        entity.setLfuLogFactor(
                integer(config, "valkey_lfu_log_factor"));

        // Server configuration

        entity.setNotifyKeyspaceEvents(
                text(config, "valkey_notify_keyspace_events"));

        entity.setTimeout(
                integer(config, "valkey_timeout"));

        entity.setIoThreads(
                integer(config, "valkey_io_threads"));

        entity.setMaxClients(
                integer(config, "valkey_maxclients"));

        entity.setTcpKeepalive(
                integer(config, "valkey_tcp_keepalive"));

        entity.setDatabaseCount(
                integer(config, "valkey_databases"));

        // Persistence configuration

        entity.setAppendOnly(
                bool(config, "valkey_appendonly"));

        entity.setAppendFsync(
                text(config, "valkey_appendfsync"));

        entity.setPersistenceEnabled(
                bool(config, "valkey_persistence"));

        // Backup configuration

        entity.setBackupHour(
                connectionMapper.backupHour(dto));

        entity.setBackupMinute(
                connectionMapper.backupMinute(dto));

        entity.setBackupIntervalHours(
                connectionMapper.backupIntervalHours(dto));

        entity.setBackupRetentionDays(
                connectionMapper.backupRetentionDays(dto));

        // Modules

        entity.setModulesEnabled(
                connectionMapper.safeJson(
                        node(config, "valkey_modules_enabled")));

        // JSON configuration

        entity.setValkeyConfig(
                connectionMapper.selected(
                        config,
                        "valkey_version",
                        "valkey_ssl",
                        "valkey_maxmemory",
                        "valkey_maxmemory_policy",
                        "valkey_lfu_decay_time",
                        "valkey_lfu_log_factor",
                        "valkey_notify_keyspace_events",
                        "valkey_timeout",
                        "valkey_io_threads",
                        "valkey_maxclients",
                        "valkey_tcp_keepalive",
                        "valkey_databases",
                        "valkey_appendonly",
                        "valkey_appendfsync",
                        "valkey_persistence",
                        "valkey_cluster_enabled"));
    }
}