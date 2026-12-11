package com.kamalkavin96.backend.aiven.mapper;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity
        .AivenMySqlServiceEntity;

import com.kamalkavin96.backend.aiven.dto.client.response
        .AivenServiceListResponse.ServiceDetails;

import com.kamalkavin96.backend.aiven.util.AivenComponentUtils;
import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;

import static com.kamalkavin96.backend.aiven.util.AivenJsonUtils.*;

import tools.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenMySqlServiceMapper {

    private final AivenServiceConnectionMapper connectionMapper;

    public void update(
            AivenMySqlServiceEntity entity,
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
        JsonNode mysql = node(config, "mysql");

        // Metadata

        entity.setMysqlVersion(
                AivenServiceVersionUtils.resolve(dto)
        );

        entity.setWriteBlockThresholdExceeded(
                bool(metadata, "write_block_threshold_exceeded")
        );

        // Features

        entity.setBackupRelocationAllowed(
                connectionMapper.feature(
                        dto,
                        "mysql_allow_backup_relocation"
                )
        );

        // MySQL configuration

        entity.setSlowQueryLog(
                bool(mysql, "slow_query_log")
        );

        entity.setLongQueryTime(
                decimal(mysql, "long_query_time")
        );

        entity.setLogOutput(
                text(mysql, "log_output")
        );

        entity.setSqlMode(
                text(mysql, "sql_mode")
        );

        entity.setSqlRequirePrimaryKey(
                bool(mysql, "sql_require_primary_key")
        );

        entity.setMaxConnections(
                integer(mysql, "max_connections")
        );

        entity.setConnectTimeout(
                integer(mysql, "connect_timeout")
        );

        entity.setWaitTimeout(
                integer(mysql, "wait_timeout")
        );

        entity.setMaxAllowedPacket(
                longValue(mysql, "max_allowed_packet")
        );

        entity.setCharacterSetServer(
                text(mysql, "character_set_server")
        );

        entity.setCollationServer(
                text(mysql, "collation_server")
        );

        entity.setDefaultTimeZone(
                text(mysql, "default_time_zone")
        );

        // Database

        String database = text(
                dto.getServiceUriParams(),
                "dbname"
        );

        if (database == null) {

            database = text(
                    dto.getServiceUriParams(),
                    "database"
            );
        }

        entity.setDatabaseName(database);

        entity.setDatabases(
                connectionMapper.safeJson(dto.getDatabases())
        );

        // Credential-free JDBC URL

        if (entity.getHost() != null
                && entity.getPort() != null
                && database != null
                && database.matches("[a-zA-Z0-9_-]+")) {

            entity.setJdbcUrl(
                    "jdbc:mysql://"
                    + entity.getHost()
                    + ":"
                    + entity.getPort()
                    + "/"
                    + database
            );

        } else {

            entity.setJdbcUrl(null);
        }

        // MySQL X Protocol

        var mysqlX = AivenComponentUtils.find(
                dto.getComponents(),
                "mysqlx"
        ).orElse(null);

        entity.setMysqlXHost(
                mysqlX == null ? null : mysqlX.getHost()
        );

        entity.setMysqlXPort(
                mysqlX == null ? null : mysqlX.getPort()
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

        entity.setMysqlConfig(
                connectionMapper.selected(
                        mysql,
                        "slow_query_log",
                        "long_query_time",
                        "log_output",
                        "sql_mode",
                        "sql_require_primary_key",
                        "max_connections",
                        "connect_timeout",
                        "wait_timeout",
                        "max_allowed_packet",
                        "character_set_server",
                        "collation_server",
                        "default_time_zone"
                )
        );
    }
}