package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.entity.OracleInstanceEntity;
import com.kamalkavin96.backend.oracle.dto.response.compute.OracleInstanceResponse;

import com.oracle.bmc.core.model.Instance;
import com.oracle.bmc.core.model.Vnic;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

public final class OracleInstanceMapper {

    private OracleInstanceMapper() {
    }

    public static OracleInstanceEntity toEntity(
            String tenancyId,
            String region,
            Instance instance,
            List<Vnic> vnics) {

        OracleInstanceEntity entity =
                new OracleInstanceEntity();

        entity.setTenancyId(tenancyId);
        entity.setRegion(region);

        entity.setInstanceId(instance.getId());
        entity.setCompartmentId(instance.getCompartmentId());
        entity.setDisplayName(instance.getDisplayName());
        entity.setAvailabilityDomain(instance.getAvailabilityDomain());
        entity.setFaultDomain(instance.getFaultDomain());
        entity.setShape(instance.getShape());
        entity.setImageId(instance.getImageId());

        entity.setLifecycleState(
                instance.getLifecycleState() == null
                        ? null
                        : instance.getLifecycleState().getValue()
        );

        entity.setFreeformTags(instance.getFreeformTags());
        entity.setDefinedTags(instance.getDefinedTags());

        if (instance.getShapeConfig() != null) {

            entity.setOcpus(
                    instance.getShapeConfig().getOcpus()
            );

            entity.setMemoryInGBs(
                    instance.getShapeConfig().getMemoryInGBs()
            );

            entity.setProcessorDescription(
                    instance.getShapeConfig().getProcessorDescription()
            );
        }

        if (instance.getTimeCreated() != null) {

            entity.setInstanceCreatedAt(
                    instance.getTimeCreated()
                            .toInstant()
                            .atOffset(ZoneOffset.UTC)
            );
        }

        entity.setNetworkDetailsAvailable(vnics != null);

        if (vnics != null) {

            List<Map<String, Object>> networkDetails =
                    new ArrayList<>();

            for (Vnic vnic : vnics) {

                Map<String, Object> network =
                        new LinkedHashMap<>();

                network.put("id", vnic.getId());
                network.put("displayName", vnic.getDisplayName());
                network.put("publicIp", vnic.getPublicIp());
                network.put("privateIp", vnic.getPrivateIp());
                network.put("subnetId", vnic.getSubnetId());
                network.put("hostnameLabel", vnic.getHostnameLabel());
                network.put("isPrimary", vnic.getIsPrimary());

                networkDetails.add(network);

                if (Boolean.TRUE.equals(vnic.getIsPrimary())) {

                    entity.setVnicId(vnic.getId());
                    entity.setSubnetId(vnic.getSubnetId());
                    entity.setPublicIp(vnic.getPublicIp());
                    entity.setPrivateIp(vnic.getPrivateIp());
                }
            }

            entity.setVnics(networkDetails);
        }

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("id", instance.getId());
        details.put("displayName", instance.getDisplayName());
        details.put("compartmentId", instance.getCompartmentId());
        details.put("region", region);
        details.put("availabilityDomain", instance.getAvailabilityDomain());
        details.put("faultDomain", instance.getFaultDomain());
        details.put("shape", instance.getShape());
        details.put("ocpus", entity.getOcpus());
        details.put("memoryInGBs", entity.getMemoryInGBs());
        details.put("lifecycleState", entity.getLifecycleState());
        details.put("imageId", instance.getImageId());
        details.put("freeformTags", instance.getFreeformTags());
        details.put("definedTags", instance.getDefinedTags());

        entity.setInstanceDetails(details);

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public static OracleInstanceResponse toResponse(
            OracleInstanceEntity entity) {

        return new OracleInstanceResponse(
                entity.getId(),
                entity.getTenancyId(),
                entity.getCompartmentId(),
                entity.getInstanceId(),
                entity.getRegion(),
                entity.getAvailabilityDomain(),
                entity.getFaultDomain(),
                entity.getDisplayName(),
                entity.getShape(),
                entity.getOcpus(),
                entity.getMemoryInGBs(),
                entity.getProcessorDescription(),
                entity.getLifecycleState(),
                entity.getImageId(),
                entity.getPublicIp(),
                entity.getPrivateIp(),
                entity.getSubnetId(),
                entity.getVnicId(),
                entity.getNetworkDetailsAvailable(),
                entity.getVnics(),
                entity.getFreeformTags(),
                entity.getDefinedTags(),
                entity.getInstanceCreatedAt(),
                entity.getSyncedAt()
        );
    }

    public static List<OracleInstanceResponse> toResponseList(
            List<OracleInstanceEntity> entities) {

        return entities.stream()
                .map(OracleInstanceMapper::toResponse)
                .toList();
    }
}