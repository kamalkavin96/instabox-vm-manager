package com.kamalkavin96.backend.aiven.mapper;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity
        .AivenPostgreSqlServiceEntity;

import com.kamalkavin96.backend.aiven.dto.client.response
        .AivenServiceListResponse.ServiceDetails;

import com.kamalkavin96.backend.aiven.util.AivenComponentUtils;
import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;

import static com.kamalkavin96.backend.aiven.util.AivenJsonUtils.*;

import tools.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenPostgreSqlServiceMapper {

    private final AivenServiceConnectionMapper connectionMapper;

    public void update(
            AivenPostgreSqlServiceEntity entity,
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
        JsonNode pg = node(config, "pg");
        JsonNode pgLookout = node(config, "pglookout");

        // Metadata

        entity.setPgVersion(
                AivenServiceVersionUtils.resolve(dto)
        );

        entity.setMaxConnections(
                integer(metadata, "max_connections")
        );

        entity.setWriteBlockThresholdExceeded(
                bool(metadata, "write_block_threshold_exceeded")
        );

        // Features

        entity.setReplicationAllowed(
                connectionMapper.feature(dto, "pg_allow_replication")
        );

        entity.setPgbouncerEnabled(
                connectionMapper.feature(dto, "pgbouncer")
        );

        entity.setPgbouncerPinnedPools(
                connectionMapper.feature(dto, "pgbouncer_pinned_pools")
        );

        entity.setPgbouncerUnpinnedPools(
                connectionMapper.feature(dto, "pgbouncer_unpinned_pools")
        );

        // PostgreSQL configuration

        entity.setHaReplicaDnsEnabled(
                bool(config, "enable_ha_replica_dns")
        );

        entity.setPgStatMonitorEnabled(
                bool(config, "pg_stat_monitor_enable")
        );

        entity.setPasswordEncryption(
                text(pg, "password_encryption")
        );

        entity.setIoWorkers(
                integer(pg, "io_workers")
        );

        entity.setIoMethod(
                text(pg, "io_method")
        );

        entity.setIoMaxConcurrency(
                integer(pg, "io_max_concurrency")
        );

        entity.setIoCombineLimit(
                integer(pg, "io_combine_limit")
        );

        entity.setIoMaxCombineLimit(
                integer(pg, "io_max_combine_limit")
        );

        entity.setMaxFailoverReplicationTimeLag(
                integer(pgLookout, "max_failover_replication_time_lag")
        );

        // Database

        entity.setDatabaseName(
                text(dto.getServiceUriParams(), "dbname")
        );

        entity.setDatabases(
                connectionMapper.safeJson(dto.getDatabases())
        );

        entity.setConnectionPools(
                connectionMapper.safeJson(dto.getConnectionPools())
        );

        // Credential-free JDBC URL

        if (entity.getHost() != null
                && entity.getPort() != null
                && entity.getDatabaseName() != null
                && entity.getDatabaseName().matches("[a-zA-Z0-9_-]+")) {

            entity.setJdbcUrl(
                    "jdbc:postgresql://"
                    + entity.getHost()
                    + ":"
                    + entity.getPort()
                    + "/"
                    + entity.getDatabaseName()
            );

        } else {

            entity.setJdbcUrl(null);
        }

        // PgBouncer

        var pgbouncer = AivenComponentUtils.find(
                dto.getComponents(),
                "pgbouncer"
        ).orElse(null);

        entity.setPgbouncerHost(
                pgbouncer == null ? null : pgbouncer.getHost()
        );

        entity.setPgbouncerPort(
                pgbouncer == null ? null : pgbouncer.getPort()
        );

        // Backup configuration

        entity.setBackupHour(
                connectionMapper.backupHour(dto)
        );

        entity.setBackupMinute(
                connectionMapper.backupMinute(dto)
        );

        entity.setBackupIntervalHours(
                connectionMapper.backupIntervalHours(dto)
        );

        entity.setBackupRetentionDays(
                connectionMapper.backupRetentionDays(dto)
        );

        // JSON configuration

        entity.setPgConfig(
                connectionMapper.selected(
                        pg,
                        "password_encryption",
                        "io_workers",
                        "io_method",
                        "io_max_concurrency",
                        "io_combine_limit",
                        "io_max_combine_limit"
                )
        );

        entity.setPgLookoutConfig(
                connectionMapper.selected(
                        pgLookout,
                        "max_failover_replication_time_lag"
                )
        );
    }
}