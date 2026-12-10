package com.kamalkavin96.backend.aiven.dto.client.service.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.service.common.AivenServiceMaintenanceDto;

import java.time.Instant;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenServiceDto(

        @JsonProperty("service_name") String serviceName,

        @JsonProperty("service_type") String serviceType,

        @JsonProperty("service_version") String serviceVersion,

        String project,

        String plan,

        @JsonProperty("cloud_name") String cloudName,

        @JsonProperty("cloud_description") String cloudDescription,

        String state,

        @JsonProperty("node_count") Integer nodeCount,

        @JsonProperty("node_cpu_count") Integer nodeCpuCount,

        @JsonProperty("node_memory_mb") Long nodeMemoryMb,

        @JsonProperty("disk_space_mb") Long diskSpaceMb,

        @JsonProperty("termination_protection") Boolean terminationProtection,

        @JsonProperty("create_time") Instant createTime,

        @JsonProperty("update_time") Instant updateTime,

        @JsonProperty("project_vpc_id") String projectVpcId,

        AivenServiceMaintenanceDto maintenance,

        Map<String, String> tags

) {
}