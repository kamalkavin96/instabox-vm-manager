package com.kamalkavin96.backend.aiven.mapper;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity.AivenOpenSearchServiceEntity;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceDetails;

import com.kamalkavin96.backend.aiven.security.AivenEncryptionService;

import com.kamalkavin96.backend.aiven.util.AivenComponentUtils;
import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;

import static com.kamalkavin96.backend.aiven.util.AivenJsonUtils.*;

import tools.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenOpenSearchServiceMapper {

    private final AivenServiceConnectionMapper connectionMapper;

    private final AivenEncryptionService encryptionService;

    public void update(
            AivenOpenSearchServiceEntity entity,
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        connectionMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        JsonNode config = dto.getUserConfig();

        JsonNode opensearch = node(config, "opensearch");

        // Metadata

        entity.setOpensearchVersion(
                AivenServiceVersionUtils.resolve(dto));

        // REST API connection

        entity.setProtocol("https");

        entity.setApiUrl(
                httpsUrl(entity.getHost(), entity.getPort()));

        // Features

        entity.setIndexPatternsEnabled(
                connectionMapper.feature(dto, "index_patterns"));

        entity.setLetsencryptEnabled(
                connectionMapper.feature(dto, "letsencrypt"));

        // OpenSearch configuration

        entity.setCustomDomain(
                text(config, "custom_domain"));

        entity.setMaxIndexCount(
                integer(config, "max_index_count"));

        entity.setClusterMaxShardsPerNode(
                integer(
                        opensearch,
                        "cluster_max_shards_per_node"));

        entity.setAutomaticIndexCreationEnabled(
                bool(opensearch, "action_auto_create_index"));

        entity.setNumberOfShards(
                integer(opensearch, "number_of_shards"));

        entity.setNumberOfReplicas(
                integer(opensearch, "number_of_replicas"));

        entity.setHttpMaxContentLength(
                integer(opensearch, "http_max_content_length"));

        entity.setSearchMaxBuckets(
                integer(opensearch, "search_max_buckets"));

        // OpenSearch Dashboards

        var dashboards = AivenComponentUtils.find(
                dto.getComponents(),
                "opensearch_dashboards").orElse(null);

        entity.setDashboardsHost(
                dashboards == null
                        ? null
                        : dashboards.getHost());

        entity.setDashboardsPort(
                dashboards == null
                        ? null
                        : dashboards.getPort());

        entity.setDashboardsUrl(
                httpsUrl(
                        entity.getDashboardsHost(),
                        entity.getDashboardsPort()));

        JsonNode dashboardsInfo = node(
                dto.getConnectionInfo(),
                "opensearch_dashboards");

        entity.setDashboardsUsername(
                text(dashboardsInfo, "username"));

        String password = text(
                dashboardsInfo,
                "password");

        if (password != null) {

            entity.setEncryptedDashboardsPassword(
                    encryptionService.encrypt(password));
        }

        // Backup configuration

        entity.setBackupHour(
                connectionMapper.backupHour(dto));

        entity.setBackupMinute(
                connectionMapper.backupMinute(dto));

        entity.setBackupIntervalHours(
                connectionMapper.backupIntervalHours(dto));

        entity.setBackupRetentionDays(
                connectionMapper.backupRetentionDays(dto));

        // JSON configuration

        entity.setOpensearchConfig(
                connectionMapper.selected(
                        opensearch,
                        "cluster_max_shards_per_node",
                        "action_auto_create_index",
                        "number_of_shards",
                        "number_of_replicas",
                        "http_max_content_length",
                        "search_max_buckets"));
    }

    private String httpsUrl(String host, Integer port) {

        if (host == null || port == null) {
            return null;
        }

        return "https://" + host + ":" + port;
    }
}