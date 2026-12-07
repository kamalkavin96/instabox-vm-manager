package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.entity.OracleStorageEntity;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;
import com.kamalkavin96.backend.oracle.dto.response.storage.OracleStorageResponse;

import com.oracle.bmc.core.model.*;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;

public final class OracleStorageMapper {

    private OracleStorageMapper() {
    }

    public static OracleStorageEntity fromVolume(
            String tenancyId,
            String region,
            Volume volume) {

        OracleStorageEntity entity = base(

                tenancyId,
                region,
                volume.getId(),
                volume.getCompartmentId(),
                volume.getDisplayName(),
                OracleStorageType.BLOCK_VOLUME
        );

        entity.setAvailabilityDomain(
                volume.getAvailabilityDomain()
        );

        entity.setLifecycleState(
                volume.getLifecycleState().getValue()
        );

        entity.setSizeInGBs(volume.getSizeInGBs());

        entity.setVpusPerGB(volume.getVpusPerGB());

        entity.setKmsKeyId(volume.getKmsKeyId());

        entity.setVolumeGroupId(volume.getVolumeGroupId());

        entity.setFreeformTags(volume.getFreeformTags());

        entity.setDefinedTags(volume.getDefinedTags());

        entity.setResourceCreatedAt(
                date(volume.getTimeCreated())
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("isHydrated", volume.getIsHydrated());

        details.put("isAutoTuneEnabled", volume.getIsAutoTuneEnabled());

        details.put("autoTunedVpusPerGB", volume.getAutoTunedVpusPerGB());

        entity.setResourceDetails(details);

        return entity;
    }


    public static OracleStorageEntity fromBootVolume(
            String tenancyId,
            String region,
            BootVolume volume) {

        OracleStorageEntity entity = base(

                tenancyId,
                region,
                volume.getId(),
                volume.getCompartmentId(),
                volume.getDisplayName(),
                OracleStorageType.BOOT_VOLUME
        );

        entity.setAvailabilityDomain(
                volume.getAvailabilityDomain()
        );

        entity.setLifecycleState(
                volume.getLifecycleState().getValue()
        );

        entity.setSizeInGBs(volume.getSizeInGBs());

        entity.setVpusPerGB(volume.getVpusPerGB());

        entity.setKmsKeyId(volume.getKmsKeyId());

        entity.setVolumeGroupId(volume.getVolumeGroupId());

        entity.setFreeformTags(volume.getFreeformTags());

        entity.setDefinedTags(volume.getDefinedTags());

        entity.setResourceCreatedAt(
                date(volume.getTimeCreated())
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("imageId", volume.getImageId());

        details.put("isHydrated", volume.getIsHydrated());

        entity.setResourceDetails(details);

        return entity;
    }


    public static OracleStorageEntity fromVolumeBackup(
            String tenancyId,
            String region,
            VolumeBackup backup) {

        OracleStorageEntity entity = base(

                tenancyId,
                region,
                backup.getId(),
                backup.getCompartmentId(),
                backup.getDisplayName(),
                OracleStorageType.BLOCK_VOLUME_BACKUP
        );

        entity.setLifecycleState(
                backup.getLifecycleState().getValue()
        );

        entity.setSourceResourceId(backup.getVolumeId());

        entity.setSizeInGBs(backup.getSizeInGBs());

        entity.setFreeformTags(backup.getFreeformTags());

        entity.setDefinedTags(backup.getDefinedTags());

        entity.setResourceCreatedAt(
                date(backup.getTimeCreated())
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put(
                "backupType",
                backup.getType() == null
                        ? null
                        : backup.getType().getValue()
        );

        details.put("uniqueSizeInGBs", backup.getUniqueSizeInGBs());

        details.put("timeExpires", date(backup.getExpirationTime()));

        entity.setResourceDetails(details);

        return entity;
    }


    public static OracleStorageEntity fromBootVolumeBackup(
            String tenancyId,
            String region,
            BootVolumeBackup backup) {

        OracleStorageEntity entity = base(

                tenancyId,
                region,
                backup.getId(),
                backup.getCompartmentId(),
                backup.getDisplayName(),
                OracleStorageType.BOOT_VOLUME_BACKUP
        );

        entity.setLifecycleState(
                backup.getLifecycleState().getValue()
        );

        entity.setSourceResourceId(
                backup.getBootVolumeId()
        );

        entity.setSizeInGBs(backup.getSizeInGBs());

        entity.setFreeformTags(backup.getFreeformTags());

        entity.setDefinedTags(backup.getDefinedTags());

        entity.setResourceCreatedAt(
                date(backup.getTimeCreated())
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put(
                "backupType",
                backup.getType() == null
                        ? null
                        : backup.getType().getValue()
        );

        details.put("uniqueSizeInGBs", backup.getUniqueSizeInGBs());

        details.put("timeExpires", date(backup.getExpirationTime()));

        entity.setResourceDetails(details);

        return entity;
    }


    public static OracleStorageEntity fromVolumeGroup(
            String tenancyId,
            String region,
            VolumeGroup group) {

        OracleStorageEntity entity = base(

                tenancyId,
                region,
                group.getId(),
                group.getCompartmentId(),
                group.getDisplayName(),
                OracleStorageType.VOLUME_GROUP
        );

        entity.setAvailabilityDomain(
                group.getAvailabilityDomain()
        );

        entity.setLifecycleState(
                group.getLifecycleState().getValue()
        );

        entity.setFreeformTags(group.getFreeformTags());

        entity.setDefinedTags(group.getDefinedTags());

        entity.setResourceCreatedAt(
                date(group.getTimeCreated())
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("volumeIds", group.getVolumeIds());

        entity.setResourceDetails(details);

        return entity;
    }


    public static OracleStorageEntity fromVolumeGroupBackup(
            String tenancyId,
            String region,
            VolumeGroupBackup backup) {

        OracleStorageEntity entity = base(

                tenancyId,
                region,
                backup.getId(),
                backup.getCompartmentId(),
                backup.getDisplayName(),
                OracleStorageType.VOLUME_GROUP_BACKUP
        );

        entity.setLifecycleState(
                backup.getLifecycleState().getValue()
        );

        entity.setSourceResourceId(
                backup.getVolumeGroupId()
        );

        entity.setResourceCreatedAt(
                date(backup.getTimeCreated())
        );

        Map<String, Object> details = new LinkedHashMap<>();

        details.put(
                "volumeBackupIds",
                backup.getVolumeBackupIds()
        );

        entity.setResourceDetails(details);

        return entity;
    }


    public static OracleStorageResponse toResponse(
            OracleStorageEntity entity) {

        return new OracleStorageResponse(

                entity.getId(),

                entity.getTenancyId(),

                entity.getCompartmentId(),

                entity.getResourceId(),

                entity.getResourceType(),

                entity.getRegion(),

                entity.getAvailabilityDomain(),

                entity.getDisplayName(),

                entity.getLifecycleState(),

                entity.getSizeInGBs(),

                entity.getVpusPerGB(),

                entity.getSourceResourceId(),

                entity.getVolumeGroupId(),

                entity.getKmsKeyId(),

                entity.getFreeformTags(),

                entity.getDefinedTags(),

                entity.getResourceDetails(),

                entity.getResourceCreatedAt(),

                entity.getSyncedAt()
        );
    }


    private static OracleStorageEntity base(

            String tenancyId,

            String region,

            String resourceId,

            String compartmentId,

            String displayName,

            OracleStorageType type) {

        OracleStorageEntity entity =
                new OracleStorageEntity();

        entity.setTenancyId(tenancyId);

        entity.setRegion(region);

        entity.setResourceId(resourceId);

        entity.setCompartmentId(compartmentId);

        entity.setDisplayName(displayName);

        entity.setResourceType(type);

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }


    private static OffsetDateTime date(Date value) {

        return value == null
                ? null
                : value.toInstant().atOffset(ZoneOffset.UTC);
    }
}