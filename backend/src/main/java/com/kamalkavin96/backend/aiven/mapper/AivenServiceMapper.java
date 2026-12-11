package com.kamalkavin96.backend.aiven.mapper;

import java.time.Instant;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.util.AivenComponentUtils;
import com.kamalkavin96.backend.aiven.util.AivenServiceVersionUtils;

import com.kamalkavin96.backend.aiven.dto.client.response
        .AivenServiceListResponse.ServiceDetails;

@Component
public class AivenServiceMapper {

    // =========================================================
    // MAIN MAPPER
    // =========================================================

    public void update(
            AivenServiceEntity entity,
            String organizationId,
            String projectId,
            ServiceDetails dto
    ) {

        Objects.requireNonNull(entity, "Entity is required");
        Objects.requireNonNull(dto, "Service details are required");

        mapIdentification(
                entity,
                organizationId,
                projectId,
                dto
        );

        mapServiceStatus(entity, dto);

        mapCloudInformation(entity, dto);

        mapResources(entity, dto);

        mapConnection(entity, dto);

        mapFeatures(entity, dto);

        mapMaintenance(entity, dto);

        mapTimestamps(entity, dto);
    }

    // =========================================================
    // IDENTIFICATION
    // =========================================================

    private void mapIdentification(
            AivenServiceEntity entity,
            String organizationId,
            String projectId,
            ServiceDetails dto
    ) {

        entity.setOrganizationId(organizationId);

        entity.setProjectId(projectId);

        entity.setServiceName(dto.getServiceName());

        entity.setServiceType(dto.getServiceType());

        entity.setServiceTypeDescription(
                dto.getServiceTypeDescription()
        );

        entity.setServiceVersion(
                AivenServiceVersionUtils.resolve(dto)
        );
    }

    // =========================================================
    // SERVICE STATUS
    // =========================================================

    private void mapServiceStatus(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setState(dto.getState());

        entity.setPlan(dto.getPlan());

        entity.setPlanPriceUsd(dto.getPlanPriceUsd());

        entity.setClusterPlan(dto.getClusterPlan());

        entity.setTerminationProtection(
                dto.getTerminationProtection()
        );
    }

    // =========================================================
    // CLOUD INFORMATION
    // =========================================================

    private void mapCloudInformation(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setCloudName(dto.getCloudName());

        entity.setCloudDescription(dto.getCloudDescription());

        entity.setCmkId(dto.getCmkId());

        entity.setProjectVpcId(dto.getProjectVpcId());
    }

    // =========================================================
    // RESOURCES
    // =========================================================

    private void mapResources(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setNodeCount(dto.getNodeCount());

        entity.setNodeCpuCount(dto.getNodeCpuCount());

        entity.setNodeMemoryMb(dto.getNodeMemoryMb());

        entity.setDiskSpaceMb(dto.getDiskSpaceMb());
    }

    // =========================================================
    // CONNECTION
    // =========================================================

    private void mapConnection(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        AivenComponentUtils.findPrimary(dto)
                .ifPresentOrElse(

                        component -> {

                            entity.setHost(component.getHost());

                            entity.setPort(component.getPort());
                        },

                        () -> {

                            entity.setHost(null);

                            entity.setPort(null);
                        }
                );
    }

    // =========================================================
    // COMMON FEATURES
    // =========================================================

    private void mapFeatures(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        Map<String, Boolean> features = dto.getFeatures();

        entity.setEnhancedLogging(
                feature(features, "enhanced_logging")
        );

        entity.setHttpProxyQueryParameters(
                feature(features, "http_proxy_query_parameters")
        );

        entity.setServiceIntegrationsEnabled(
                feature(features, "service_integrations")
        );

        entity.setKafkaConnectServiceIntegration(
                feature(features, "kafka_connect_service_integration")
        );
    }

    private Boolean feature(
            Map<String, Boolean> features,
            String key
    ) {

        return features == null
                ? null
                : features.get(key);
    }

    // =========================================================
    // MAINTENANCE
    // =========================================================

    private void mapMaintenance(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        var maintenance = dto.getMaintenance();

        if (maintenance == null) {

            entity.setMaintenanceDay(null);

            entity.setMaintenanceTime(null);

            entity.setMaintenanceEnabled(null);

            return;
        }

        entity.setMaintenanceDay(
                maintenance.getDow()
        );

        entity.setMaintenanceTime(
                maintenance.getTime() != null
                        ? maintenance.getTime().toString()
                        : null
        );

        entity.setMaintenanceEnabled(
                maintenance.getEnabled()
        );
    }

    // =========================================================
    // TIMESTAMPS
    // =========================================================

    private void mapTimestamps(
            AivenServiceEntity entity,
            ServiceDetails dto
    ) {

        entity.setCreateTime(dto.getCreateTime());

        entity.setUpdateTime(dto.getUpdateTime());

        entity.setFirstUseTime(dto.getFirstUseTime());

        entity.setSyncedAt(Instant.now());
    }
}