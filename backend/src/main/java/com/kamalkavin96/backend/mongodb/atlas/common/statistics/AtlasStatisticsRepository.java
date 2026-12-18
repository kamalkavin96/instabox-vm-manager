package com.kamalkavin96.backend.mongodb.atlas.common.statistics;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class AtlasStatisticsRepository {
    private final NamedParameterJdbcTemplate jdbcTemplate;

    // ==================================================
    // ACCOUNT STATISTICS
    // ==================================================
    public AccountStatistics getAccountStatistics(UUID accountId) {
        String sql =
                """
                SELECT
                    COUNT(*) AS total,

                    COUNT(*) FILTER (
                        WHERE enabled = true
                    ) AS enabled,

                    COUNT(*) FILTER (
                        WHERE enabled = false
                    ) AS disabled,

                    COUNT(*) FILTER (
                        WHERE status = 'ACTIVE'
                    ) AS active,

                    COUNT(*) FILTER (
                        WHERE status = 'INVALID_CREDENTIALS'
                    ) AS invalid_credentials,

                    COUNT(*) FILTER (
                        WHERE status = 'ACCESS_DENIED'
                    ) AS access_denied,

                    COUNT(*) FILTER (
                        WHERE auth_type = 'API_KEY'
                    ) AS api_keys,

                    COUNT(*) FILTER (
                        WHERE auth_type = 'SERVICE_ACCOUNT'
                    ) AS service_accounts,

                    COUNT(*) FILTER (
                        WHERE sync_status = 'SYNCING'
                    ) AS syncing

                FROM atlas_accounts
                WHERE 1 = 1
                """;
        MapSqlParameterSource parameters = new MapSqlParameterSource();
        if (accountId != null) {
            sql += " AND id = :accountId";
            parameters.addValue("accountId", accountId);
        }
        return jdbcTemplate.queryForObject(
                sql,
                parameters,
                (rs, rowNum) ->
                        new AccountStatistics(
                                rs.getLong("total"),
                                rs.getLong("enabled"),
                                rs.getLong("disabled"),
                                rs.getLong("active"),
                                rs.getLong("invalid_credentials"),
                                rs.getLong("access_denied"),
                                rs.getLong("api_keys"),
                                rs.getLong("service_accounts"),
                                rs.getLong("syncing")));
    }

    // ==================================================
    // ORGANIZATION STATISTICS
    // ==================================================
    public ResourceStatistics getOrganizationStatistics(UUID accountId, UUID organizationId) {
        return getResourceStatistics(ResourceTable.ORGANIZATION, accountId, organizationId, null);
    }

    // ==================================================
    // PROJECT STATISTICS
    // ==================================================
    public ResourceStatistics getProjectStatistics(UUID accountId, UUID organizationId, UUID projectId) {
        return getResourceStatistics(ResourceTable.PROJECT, accountId, organizationId, projectId);
    }

    // ==================================================
    // COMMON RESOURCE STATISTICS
    // ==================================================
    private ResourceStatistics getResourceStatistics(
            ResourceTable table,
            UUID accountId,
            UUID organizationId,
            UUID projectId
    ) {
        StringBuilder sql =
                new StringBuilder(
                        """
                        SELECT
                            COUNT(*) AS total,

                            COUNT(*) FILTER (
                                WHERE resource_status = 'ACTIVE'
                            ) AS active,

                            COUNT(*) FILTER (
                                WHERE resource_status = 'UNAVAILABLE'
                            ) AS unavailable,

                            COUNT(*) FILTER (
                                WHERE resource_status = 'UNKNOWN'
                            ) AS unknown,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'PENDING'
                            ) AS pending,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'SYNCING'
                            ) AS syncing,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'SUCCESS'
                            ) AS synced,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'PARTIAL_SUCCESS'
                            ) AS partially_synced,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'FAILED'
                            ) AS failed

                        FROM
                        """);
        sql.append(table.tableName);
        sql.append(" WHERE 1 = 1");
        MapSqlParameterSource parameters = new MapSqlParameterSource();
        appendFilter(sql, parameters, "account_id", "accountId", accountId);
        if (table == ResourceTable.ORGANIZATION) {
            appendFilter(sql, parameters, "id", "organizationId", organizationId);
        } else {
            appendFilter(sql, parameters, "organization_id", "organizationId", organizationId);
            appendFilter(sql, parameters, "id", "projectId", projectId);
        }
        return jdbcTemplate.queryForObject(
                sql.toString(),
                parameters,
                (rs, rowNum) ->
                        new ResourceStatistics(
                                rs.getLong("total"),
                                rs.getLong("active"),
                                rs.getLong("unavailable"),
                                rs.getLong("unknown"),
                                rs.getLong("pending"),
                                rs.getLong("syncing"),
                                rs.getLong("synced"),
                                rs.getLong("partially_synced"),
                                rs.getLong("failed")));
    }

    // ==================================================
    // CLUSTER STATISTICS
    // ==================================================
    public ClusterStatistics getClusterStatistics(
            UUID accountId,
            UUID organizationId,
            UUID projectId,
            UUID clusterId
    ) {
        StringBuilder sql =
                new StringBuilder(
                        """
                        SELECT
                            COUNT(*) AS total,

                            COUNT(*) FILTER (
                                WHERE deployment_type = 'FREE'
                            ) AS free,

                            COUNT(*) FILTER (
                                WHERE deployment_type = 'FLEX'
                            ) AS flex,

                            COUNT(*) FILTER (
                                WHERE deployment_type = 'DEDICATED'
                            ) AS dedicated,

                            COUNT(*) FILTER (
                                WHERE deployment_type IS NULL
                                   OR deployment_type NOT IN (
                                       'FREE', 'FLEX', 'DEDICATED'
                                   )
                            ) AS unknown_deployment,

                            COUNT(*) FILTER (
                                WHERE provider_name = 'AWS'
                            ) AS aws,

                            COUNT(*) FILTER (
                                WHERE provider_name = 'GCP'
                            ) AS gcp,

                            COUNT(*) FILTER (
                                WHERE provider_name = 'AZURE'
                            ) AS azure,

                            COUNT(*) FILTER (
                                WHERE provider_name IS NULL
                                   OR provider_name NOT IN (
                                       'AWS', 'GCP', 'AZURE'
                                   )
                            ) AS other_provider,

                            COUNT(*) FILTER (
                                WHERE resource_status = 'ACTIVE'
                            ) AS active,

                            COUNT(*) FILTER (
                                WHERE resource_status = 'UNAVAILABLE'
                            ) AS unavailable,

                            COUNT(*) FILTER (
                                WHERE resource_status = 'UNKNOWN'
                            ) AS unknown_resource,

                            COUNT(*) FILTER (
                                WHERE state_name = 'IDLE'
                            ) AS idle,

                            COUNT(*) FILTER (
                                WHERE state_name = 'CREATING'
                            ) AS creating,

                            COUNT(*) FILTER (
                                WHERE state_name = 'UPDATING'
                            ) AS updating,

                            COUNT(*) FILTER (
                                WHERE state_name = 'DELETING'
                            ) AS deleting,

                            COUNT(*) FILTER (
                                WHERE paused = true
                            ) AS paused,

                            COUNT(*) FILTER (
                                WHERE paused = false
                            ) AS unpaused,

                            COUNT(*) FILTER (
                                WHERE paused IS NULL
                            ) AS unknown_paused,

                            COUNT(*) FILTER (
                                WHERE backup_enabled = true
                            ) AS backup_enabled,

                            COUNT(*) FILTER (
                                WHERE backup_enabled = false
                            ) AS backup_disabled,

                            COUNT(*) FILTER (
                                WHERE backup_enabled IS NULL
                            ) AS unknown_backup,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'PENDING'
                            ) AS pending,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'SYNCING'
                            ) AS syncing,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'SUCCESS'
                            ) AS synced,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'PARTIAL_SUCCESS'
                            ) AS partially_synced,

                            COUNT(*) FILTER (
                                WHERE sync_status = 'FAILED'
                            ) AS failed

                        FROM atlas_clusters
                        WHERE 1 = 1
                        """);
        MapSqlParameterSource parameters = new MapSqlParameterSource();
        appendFilter(sql, parameters, "account_id", "accountId", accountId);
        appendFilter(sql, parameters, "organization_id", "organizationId", organizationId);
        appendFilter(sql, parameters, "project_id", "projectId", projectId);
        appendFilter(sql, parameters, "id", "clusterId", clusterId);
        return jdbcTemplate.queryForObject(
                sql.toString(),
                parameters,
                (rs, rowNum) ->
                        new ClusterStatistics(
                                rs.getLong("total"),
                                rs.getLong("free"),
                                rs.getLong("flex"),
                                rs.getLong("dedicated"),
                                rs.getLong("unknown_deployment"),
                                rs.getLong("aws"),
                                rs.getLong("gcp"),
                                rs.getLong("azure"),
                                rs.getLong("other_provider"),
                                rs.getLong("active"),
                                rs.getLong("unavailable"),
                                rs.getLong("unknown_resource"),
                                rs.getLong("idle"),
                                rs.getLong("creating"),
                                rs.getLong("updating"),
                                rs.getLong("deleting"),
                                rs.getLong("paused"),
                                rs.getLong("unpaused"),
                                rs.getLong("unknown_paused"),
                                rs.getLong("backup_enabled"),
                                rs.getLong("backup_disabled"),
                                rs.getLong("unknown_backup"),
                                rs.getLong("pending"),
                                rs.getLong("syncing"),
                                rs.getLong("synced"),
                                rs.getLong("partially_synced"),
                                rs.getLong("failed")));
    }

    // ==================================================
    // CONNECTION STATISTICS
    // ==================================================
    public ConnectionStatistics getConnectionStatistics(
            UUID accountId,
            UUID organizationId,
            UUID projectId,
            UUID clusterId
    ) {
        StringBuilder sql =
                new StringBuilder(
                        """
                        SELECT
                            COUNT(*) AS total,

                            COUNT(*) FILTER (
                                WHERE default_connection = true
                            ) AS default_connections,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'CONNECTED'
                            ) AS connected,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'NOT_TESTED'
                            ) AS not_tested,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'TESTING'
                            ) AS testing,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'AUTHENTICATION_FAILED'
                            ) AS authentication_failed,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'CONNECTION_TIMEOUT'
                            ) AS connection_timeout,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'NETWORK_ERROR'
                            ) AS network_error,

                            COUNT(*) FILTER (
                                WHERE connection_status = 'FAILED'
                            ) AS failed

                        FROM atlas_cluster_connections
                        WHERE 1 = 1
                        """);
        MapSqlParameterSource parameters = new MapSqlParameterSource();
        appendFilter(sql, parameters, "account_id", "accountId", accountId);
        appendFilter(sql, parameters, "organization_id", "organizationId", organizationId);
        appendFilter(sql, parameters, "project_id", "projectId", projectId);
        appendFilter(sql, parameters, "cluster_id", "clusterId", clusterId);
        return jdbcTemplate.queryForObject(
                sql.toString(),
                parameters,
                (rs, rowNum) ->
                        new ConnectionStatistics(
                                rs.getLong("total"),
                                rs.getLong("default_connections"),
                                rs.getLong("connected"),
                                rs.getLong("not_tested"),
                                rs.getLong("testing"),
                                rs.getLong("authentication_failed"),
                                rs.getLong("connection_timeout"),
                                rs.getLong("network_error"),
                                rs.getLong("failed")));
    }

    // ==================================================
    // COMMON FILTER BUILDER
    // ==================================================
    private void appendFilter(
            StringBuilder sql,
            MapSqlParameterSource parameters,
            String column,
            String parameterName,
            UUID value
    ) {
        if (value == null) {
            return;
        }
        sql.append(" AND ").append(column).append(" = :").append(parameterName);
        parameters.addValue(parameterName, value);
    }

    // ==================================================
    // INTERNAL TABLE DEFINITIONS
    // ==================================================
    private enum ResourceTable {
        ORGANIZATION("atlas_organizations"),
        PROJECT("atlas_projects");
        private final String tableName;

        ResourceTable(String tableName) {
            this.tableName = tableName;
        }
    }

    // ==================================================
    // INTERNAL STATISTICS RECORDS
    // ==================================================
    public record AccountStatistics(

            long total,
            long enabled,
            long disabled,
            long active,
            long invalidCredentials,
            long accessDenied,
            long apiKeys,
            long serviceAccounts,
            long syncing
        ) {}

    public record ResourceStatistics(

            long total,
            long active,
            long unavailable,
            long unknown,
            long pending,
            long syncing,
            long synced,
            long partiallySynced,
            long failed
        ) {}

    public record ClusterStatistics(

            long total,
            long free,
            long flex,
            long dedicated,
            long unknownDeployment,
            long aws,
            long gcp,
            long azure,
            long otherProvider,
            long active,
            long unavailable,
            long unknownResource,
            long idle,
            long creating,
            long updating,
            long deleting,
            long paused,
            long unpaused,
            long unknownPaused,
            long backupEnabled,
            long backupDisabled,
            long unknownBackup,
            long pending,
            long syncing,
            long synced,
            long partiallySynced,
            long failed
        ) {}

    public record ConnectionStatistics(

            long total,
            long defaultConnections,
            long connected,
            long notTested,
            long testing,
            long authenticationFailed,
            long connectionTimeout,
            long networkError,
            long failed
        ) {
            public long totalFailed() {
                return authenticationFailed + connectionTimeout + networkError + failed;
            }
    }
}
