package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.entity.OracleHeatWaveEntity;
import com.kamalkavin96.backend.oracle.dto.response.heatwave
        .OracleHeatWaveResponse;
import com.oracle.bmc.mysql.model.DbSystem;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class OracleHeatWaveMapper {

    private OracleHeatWaveMapper() {
    }

    public static OracleHeatWaveEntity toEntity(
            String tenancyId,
            String region,
            DbSystem db
    ) {

        OracleHeatWaveEntity entity =
                new OracleHeatWaveEntity();

        entity.setTenancyId(tenancyId);
        entity.setRegion(region);

        entity.setDbSystemId(db.getId());
        entity.setCompartmentId(db.getCompartmentId());

        entity.setDisplayName(db.getDisplayName());
        entity.setDescription(db.getDescription());

        entity.setLifecycleState(
                db.getLifecycleState() == null
                        ? null
                        : db.getLifecycleState().getValue()
        );

        entity.setLifecycleDetails(
                db.getLifecycleDetails()
        );

        entity.setShapeName(db.getShapeName());
        entity.setMysqlVersion(db.getMysqlVersion());

        entity.setAvailabilityDomain(
                db.getAvailabilityDomain()
        );

        entity.setFaultDomain(db.getFaultDomain());

        entity.setConfigurationId(
                db.getConfigurationId()
        );

        entity.setSubnetId(db.getSubnetId());

        entity.setHostnameLabel(
                db.getHostnameLabel()
        );

        entity.setIpAddress(db.getIpAddress());

        entity.setPort(db.getPort());
        entity.setPortX(db.getPortX());

        entity.setDataStorageSizeInGBs(
                db.getDataStorageSizeInGBs()
        );

        entity.setHighlyAvailable(
                db.getIsHighlyAvailable()
        );

        entity.setHeatWaveClusterAttached(
                db.getIsHeatWaveClusterAttached()
        );

        entity.setBackupEnabled(
                db.getBackupPolicy() == null
                        ? null
                        : db.getBackupPolicy().getIsEnabled()
        );

        entity.setFreeformTags(
                db.getFreeformTags()
        );

        entity.setDefinedTags(
                db.getDefinedTags()
        );

        entity.setDbCreatedAt(
                toOffsetDateTime(db.getTimeCreated())
        );

        entity.setDbUpdatedAt(
                toOffsetDateTime(db.getTimeUpdated())
        );

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        entity.setDbSystemDetails(
                toDetails(entity)
        );

        return entity;
    }

    public static Map<String, Object> toDetails(
            OracleHeatWaveEntity entity
    ) {

        Map<String, Object> details =
                new LinkedHashMap<>();

        details.put("id", entity.getDbSystemId());
        details.put("displayName", entity.getDisplayName());
        details.put("description", entity.getDescription());
        details.put("compartmentId", entity.getCompartmentId());
        details.put("region", entity.getRegion());
        details.put("shapeName", entity.getShapeName());
        details.put("mysqlVersion", entity.getMysqlVersion());
        details.put("lifecycleState", entity.getLifecycleState());
        details.put("lifecycleDetails", entity.getLifecycleDetails());
        details.put("availabilityDomain", entity.getAvailabilityDomain());
        details.put("faultDomain", entity.getFaultDomain());
        details.put("configurationId", entity.getConfigurationId());
        details.put("subnetId", entity.getSubnetId());
        details.put("hostnameLabel", entity.getHostnameLabel());
        details.put("ipAddress", entity.getIpAddress());
        details.put("port", entity.getPort());
        details.put("portX", entity.getPortX());

        details.put(
                "dataStorageSizeInGBs",
                entity.getDataStorageSizeInGBs()
        );

        details.put(
                "isHighlyAvailable",
                entity.getHighlyAvailable()
        );

        details.put(
                "isHeatWaveClusterAttached",
                entity.getHeatWaveClusterAttached()
        );

        details.put(
                "backupEnabled",
                entity.getBackupEnabled()
        );

        details.put("freeformTags", entity.getFreeformTags());
        details.put("definedTags", entity.getDefinedTags());

        return details;
    }

    public static OracleHeatWaveResponse toResponse(
            OracleHeatWaveEntity entity
    ) {

        return new OracleHeatWaveResponse(

                entity.getId(),
                entity.getTenancyId(),
                entity.getCompartmentId(),
                entity.getDbSystemId(),
                entity.getRegion(),
                entity.getDisplayName(),
                entity.getDescription(),
                entity.getLifecycleState(),
                entity.getLifecycleDetails(),
                entity.getShapeName(),
                entity.getMysqlVersion(),
                entity.getAvailabilityDomain(),
                entity.getFaultDomain(),
                entity.getConfigurationId(),
                entity.getSubnetId(),
                entity.getHostnameLabel(),
                entity.getIpAddress(),
                entity.getPort(),
                entity.getPortX(),
                entity.getDataStorageSizeInGBs(),
                entity.getHighlyAvailable(),
                entity.getHeatWaveClusterAttached(),
                entity.getBackupEnabled(),
                entity.getFreeformTags(),
                entity.getDefinedTags(),
                entity.getDbCreatedAt(),
                entity.getDbUpdatedAt(),
                entity.getSyncedAt()

        );
    }

    public static List<OracleHeatWaveResponse> toResponseList(
            List<OracleHeatWaveEntity> entities
    ) {

        return entities.stream()
                .map(OracleHeatWaveMapper::toResponse)
                .toList();
    }

    private static OffsetDateTime toOffsetDateTime(
            Date date
    ) {

        return date == null
                ? null
                : date.toInstant().atOffset(ZoneOffset.UTC);
    }
}