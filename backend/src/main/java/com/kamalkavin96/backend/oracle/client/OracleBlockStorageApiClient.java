package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.kamalkavin96.backend.oracle.entity.OracleStorageEntity;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;
import com.kamalkavin96.backend.oracle.mapper.OracleStorageMapper;
import com.kamalkavin96.backend.oracle.dto.request.storage.*;

import com.oracle.bmc.core.BlockstorageClient;
import com.oracle.bmc.core.model.*;
import com.oracle.bmc.core.requests.*;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class OracleBlockStorageApiClient {

    private final OracleClientFactory clientFactory;

    private final OracleCredentialService credentialService;


    private BlockstorageClient client(
            String tenancyId,
            String region) {

        return clientFactory.createBlockStorageClient(

                credentialService.getAuthenticationProvider(
                        tenancyId
                ),

                region
        );
    }


    // ==================================================
    // LIST STORAGE RESOURCES
    // ==================================================

    public List<OracleStorageEntity> listResources(

            String tenancyId,

            String compartmentId,

            String region,

            String availabilityDomain,

            OracleStorageType type) {

        List<OracleStorageEntity> resources =
                new ArrayList<>();

        try (BlockstorageClient client =
                     client(tenancyId, region)) {

            switch (type) {

                case BLOCK_VOLUME -> {

                    for (Volume volume :
                            client.getPaginators()
                                    .listVolumesRecordIterator(

                                            ListVolumesRequest.builder()

                                                    .compartmentId(compartmentId)

                                                    .build()
                                    )) {

                        resources.add(
                                OracleStorageMapper.fromVolume(
                                        tenancyId,
                                        region,
                                        volume
                                )
                        );
                    }
                }

                case BOOT_VOLUME -> {

                    for (BootVolume volume :
                            client.getPaginators()
                                    .listBootVolumesRecordIterator(

                                            ListBootVolumesRequest.builder()

                                                    .compartmentId(compartmentId)

                                                    .availabilityDomain(
                                                            availabilityDomain
                                                    )

                                                    .build()
                                    )) {

                        resources.add(
                                OracleStorageMapper.fromBootVolume(
                                        tenancyId,
                                        region,
                                        volume
                                )
                        );
                    }
                }

                case BLOCK_VOLUME_BACKUP -> {

                    for (VolumeBackup backup :
                            client.getPaginators()
                                    .listVolumeBackupsRecordIterator(

                                            ListVolumeBackupsRequest.builder()

                                                    .compartmentId(compartmentId)

                                                    .build()
                                    )) {

                        resources.add(
                                OracleStorageMapper.fromVolumeBackup(
                                        tenancyId,
                                        region,
                                        backup
                                )
                        );
                    }
                }

                case BOOT_VOLUME_BACKUP -> {

                    for (BootVolumeBackup backup :
                            client.getPaginators()
                                    .listBootVolumeBackupsRecordIterator(

                                            ListBootVolumeBackupsRequest.builder()

                                                    .compartmentId(compartmentId)

                                                    .build()
                                    )) {

                        resources.add(
                                OracleStorageMapper.fromBootVolumeBackup(
                                        tenancyId,
                                        region,
                                        backup
                                )
                        );
                    }
                }

                case VOLUME_GROUP -> {

                    for (VolumeGroup group :
                            client.getPaginators()
                                    .listVolumeGroupsRecordIterator(

                                            ListVolumeGroupsRequest.builder()

                                                    .compartmentId(compartmentId)

                                                    .build()
                                    )) {

                        resources.add(
                                OracleStorageMapper.fromVolumeGroup(
                                        tenancyId,
                                        region,
                                        group
                                )
                        );
                    }
                }

                case VOLUME_GROUP_BACKUP -> {

                    for (VolumeGroupBackup backup :
                            client.getPaginators()
                                    .listVolumeGroupBackupsRecordIterator(

                                            ListVolumeGroupBackupsRequest.builder()

                                                    .compartmentId(compartmentId)

                                                    .build()
                                    )) {

                        resources.add(
                                OracleStorageMapper.fromVolumeGroupBackup(
                                        tenancyId,
                                        region,
                                        backup
                                )
                        );
                    }
                }

                default -> throw new IllegalArgumentException(
                        "Unsupported inventory type: " + type
                );
            }
        }

        return resources;
    }


    // ==================================================
    // GET RESOURCE
    // ==================================================

    public OracleStorageEntity getResource(
            OracleStorageEntity existing) {

        String tenancyId = existing.getTenancyId();

        String region = existing.getRegion();

        String resourceId = existing.getResourceId();

        try (BlockstorageClient client =
                     client(tenancyId, region)) {

            return switch (existing.getResourceType()) {

                case BLOCK_VOLUME ->
                        OracleStorageMapper.fromVolume(

                                tenancyId,

                                region,

                                client.getVolume(

                                        GetVolumeRequest.builder()
                                                .volumeId(resourceId)
                                                .build()

                                ).getVolume()
                        );

                case BOOT_VOLUME ->
                        OracleStorageMapper.fromBootVolume(

                                tenancyId,

                                region,

                                client.getBootVolume(

                                        GetBootVolumeRequest.builder()
                                                .bootVolumeId(resourceId)
                                                .build()

                                ).getBootVolume()
                        );

                case BLOCK_VOLUME_BACKUP ->
                        OracleStorageMapper.fromVolumeBackup(

                                tenancyId,

                                region,

                                client.getVolumeBackup(

                                        GetVolumeBackupRequest.builder()
                                                .volumeBackupId(resourceId)
                                                .build()

                                ).getVolumeBackup()
                        );

                case BOOT_VOLUME_BACKUP ->
                        OracleStorageMapper.fromBootVolumeBackup(

                                tenancyId,

                                region,

                                client.getBootVolumeBackup(

                                        GetBootVolumeBackupRequest.builder()
                                                .bootVolumeBackupId(resourceId)
                                                .build()

                                ).getBootVolumeBackup()
                        );

                case VOLUME_GROUP ->
                        OracleStorageMapper.fromVolumeGroup(

                                tenancyId,

                                region,

                                client.getVolumeGroup(

                                        GetVolumeGroupRequest.builder()
                                                .volumeGroupId(resourceId)
                                                .build()

                                ).getVolumeGroup()
                        );

                case VOLUME_GROUP_BACKUP ->
                        OracleStorageMapper.fromVolumeGroupBackup(

                                tenancyId,

                                region,

                                client.getVolumeGroupBackup(

                                        GetVolumeGroupBackupRequest.builder()
                                                .volumeGroupBackupId(resourceId)
                                                .build()

                                ).getVolumeGroupBackup()
                        );

                default -> throw new IllegalArgumentException(
                        "Unsupported resource type"
                );
            };
        }
    }


    // ==================================================
    // CREATE BLOCK VOLUME
    // ==================================================

    public OracleStorageEntity createVolume(

            String tenancyId,

            OracleVolumeCreateRequest request,

            String retryToken) {

        try (BlockstorageClient client =
                     client(tenancyId, request.region())) {

            var builder = CreateVolumeDetails.builder()

                    .compartmentId(request.compartmentId())

                    .availabilityDomain(request.availabilityDomain())

                    .displayName(request.displayName())

                    .sizeInGBs(request.sizeInGBs())

                    .vpusPerGB(
                            request.vpusPerGB() == null
                                    ? 10L
                                    : request.vpusPerGB()
                    );

            if (request.kmsKeyId() != null) {

                builder.kmsKeyId(request.kmsKeyId());
            }

            if (request.freeformTags() != null) {

                builder.freeformTags(request.freeformTags());
            }

            if (request.definedTags() != null) {

                builder.definedTags(request.definedTags());
            }

            Volume volume = client.createVolume(

                    CreateVolumeRequest.builder()

                            .createVolumeDetails(builder.build())

                            .opcRetryToken(retryToken)

                            .build()

            ).getVolume();

            return OracleStorageMapper.fromVolume(

                    tenancyId,

                    request.region(),

                    volume
            );
        }
    }


    // ==================================================
    // UPDATE BLOCK OR BOOT VOLUME
    // ==================================================

    public OracleStorageEntity updateVolume(

            OracleStorageEntity existing,

            OracleVolumeUpdateRequest request) {

        String tenancyId = existing.getTenancyId();

        String region = existing.getRegion();

        String resourceId = existing.getResourceId();

        try (BlockstorageClient client =
                     client(tenancyId, region)) {

            if (existing.getResourceType()
                    == OracleStorageType.BLOCK_VOLUME) {

                var current = client.getVolume(

                        GetVolumeRequest.builder()

                                .volumeId(resourceId)

                                .build()
                );

                var builder = UpdateVolumeDetails.builder();

                if (request.displayName() != null)
                    builder.displayName(request.displayName());

                if (request.sizeInGBs() != null)
                    builder.sizeInGBs(request.sizeInGBs());

                if (request.vpusPerGB() != null)
                    builder.vpusPerGB(request.vpusPerGB());

                if (request.freeformTags() != null)
                    builder.freeformTags(request.freeformTags());

                if (request.definedTags() != null)
                    builder.definedTags(request.definedTags());

                Volume volume = client.updateVolume(

                        UpdateVolumeRequest.builder()

                                .volumeId(resourceId)

                                .ifMatch(current.getEtag())

                                .updateVolumeDetails(builder.build())

                                .build()

                ).getVolume();

                return OracleStorageMapper.fromVolume(
                        tenancyId,
                        region,
                        volume
                );
            }

            if (existing.getResourceType()
                    == OracleStorageType.BOOT_VOLUME) {

                var current = client.getBootVolume(

                        GetBootVolumeRequest.builder()

                                .bootVolumeId(resourceId)

                                .build()
                );

                var builder = UpdateBootVolumeDetails.builder();

                if (request.displayName() != null)
                    builder.displayName(request.displayName());

                if (request.sizeInGBs() != null)
                    builder.sizeInGBs(request.sizeInGBs());

                if (request.vpusPerGB() != null)
                    builder.vpusPerGB(request.vpusPerGB());

                if (request.freeformTags() != null)
                    builder.freeformTags(request.freeformTags());

                if (request.definedTags() != null)
                    builder.definedTags(request.definedTags());

                BootVolume volume = client.updateBootVolume(

                        UpdateBootVolumeRequest.builder()

                                .bootVolumeId(resourceId)

                                .ifMatch(current.getEtag())

                                .updateBootVolumeDetails(builder.build())

                                .build()

                ).getBootVolume();

                return OracleStorageMapper.fromBootVolume(
                        tenancyId,
                        region,
                        volume
                );
            }

            throw new IllegalArgumentException(
                    "Only block and boot volumes can be updated"
            );
        }
    }


    // ==================================================
    // CLONE BLOCK VOLUME
    // ==================================================

    public OracleStorageEntity cloneVolume(

            OracleStorageEntity source,

            OracleVolumeRestoreRequest request,

            String retryToken) {

        try (BlockstorageClient client =
                     client(
                             source.getTenancyId(),
                             source.getRegion()
                     )) {

            var builder = CreateVolumeDetails.builder()

                    .compartmentId(request.compartmentId())

                    .availabilityDomain(request.availabilityDomain())

                    .displayName(request.displayName())

                    .sourceDetails(

                            VolumeSourceFromVolumeDetails.builder()

                                    .id(source.getResourceId())

                                    .build()
                    );

            if (request.sizeInGBs() != null)
                builder.sizeInGBs(request.sizeInGBs());

            if (request.vpusPerGB() != null)
                builder.vpusPerGB(request.vpusPerGB());

            Volume volume = client.createVolume(

                    CreateVolumeRequest.builder()

                            .createVolumeDetails(builder.build())

                            .opcRetryToken(retryToken)

                            .build()

            ).getVolume();

            return OracleStorageMapper.fromVolume(

                    source.getTenancyId(),

                    source.getRegion(),

                    volume
            );
        }
    }


    // ==================================================
    // DELETE STORAGE RESOURCE
    // ==================================================

    public void deleteResource(
            OracleStorageEntity entity) {

        String id = entity.getResourceId();

        try (BlockstorageClient client =
                     client(
                             entity.getTenancyId(),
                             entity.getRegion()
                     )) {

            switch (entity.getResourceType()) {

                case BLOCK_VOLUME ->
                        client.deleteVolume(

                                DeleteVolumeRequest.builder()
                                        .volumeId(id)
                                        .build()
                        );

                case BOOT_VOLUME ->
                        client.deleteBootVolume(

                                DeleteBootVolumeRequest.builder()
                                        .bootVolumeId(id)
                                        .build()
                        );

                case BLOCK_VOLUME_BACKUP ->
                        client.deleteVolumeBackup(

                                DeleteVolumeBackupRequest.builder()
                                        .volumeBackupId(id)
                                        .build()
                        );

                case BOOT_VOLUME_BACKUP ->
                        client.deleteBootVolumeBackup(

                                DeleteBootVolumeBackupRequest.builder()
                                        .bootVolumeBackupId(id)
                                        .build()
                        );

                case VOLUME_GROUP ->
                        client.deleteVolumeGroup(

                                DeleteVolumeGroupRequest.builder()
                                        .volumeGroupId(id)
                                        .build()
                        );

                case VOLUME_GROUP_BACKUP ->
                        client.deleteVolumeGroupBackup(

                                DeleteVolumeGroupBackupRequest.builder()
                                        .volumeGroupBackupId(id)
                                        .build()
                        );

                default -> throw new IllegalArgumentException(
                        "Unsupported deletion type"
                );
            }
        }
    }


    // ==================================================
    // CHANGE COMPARTMENT
    // ==================================================

    public void changeCompartment(

            OracleStorageEntity entity,

            String targetCompartmentId) {

        try (BlockstorageClient client =
                     client(
                             entity.getTenancyId(),
                             entity.getRegion()
                     )) {

            switch (entity.getResourceType()) {

                case BLOCK_VOLUME ->
                        client.changeVolumeCompartment(

                                ChangeVolumeCompartmentRequest.builder()

                                        .volumeId(entity.getResourceId())

                                        .changeVolumeCompartmentDetails(

                                                ChangeVolumeCompartmentDetails
                                                        .builder()

                                                        .compartmentId(
                                                                targetCompartmentId
                                                        )

                                                        .build()
                                        )

                                        .build()
                        );

                case BOOT_VOLUME ->
                        client.changeBootVolumeCompartment(

                                ChangeBootVolumeCompartmentRequest.builder()

                                        .bootVolumeId(entity.getResourceId())

                                        .changeBootVolumeCompartmentDetails(

                                                ChangeBootVolumeCompartmentDetails
                                                        .builder()

                                                        .compartmentId(
                                                                targetCompartmentId
                                                        )

                                                        .build()
                                        )

                                        .build()
                        );

                default -> throw new IllegalArgumentException(
                        "Unsupported compartment change"
                );
            }
        }
    }
}