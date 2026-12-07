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

@Component
@RequiredArgsConstructor
public class OracleVolumeBackupApiClient {

    private final OracleClientFactory clientFactory;

    private final OracleCredentialService credentialService;

    private BlockstorageClient client(
            OracleStorageEntity resource) {

        return clientFactory.createBlockStorageClient(

                credentialService.getAuthenticationProvider(
                        resource.getTenancyId()
                ),

                resource.getRegion()
        );
    }


    public OracleStorageEntity createBackup(

            OracleStorageEntity source,

            OracleVolumeBackupRequest request,

            String retryToken) {

        boolean full = "FULL".equals(request.backupType());

        try (BlockstorageClient client = client(source)) {

            if (source.getResourceType()
                    == OracleStorageType.BLOCK_VOLUME) {

                VolumeBackup backup = client.createVolumeBackup(

                        CreateVolumeBackupRequest.builder()

                                .createVolumeBackupDetails(

                                        CreateVolumeBackupDetails.builder()

                                                .volumeId(source.getResourceId())

                                                .displayName(request.displayName())

                                                .type(
                                                        full
                                                                ? CreateVolumeBackupDetails.Type.Full
                                                                : CreateVolumeBackupDetails.Type.Incremental
                                                )

                                                .build()
                                )

                                .opcRetryToken(retryToken)

                                .build()

                ).getVolumeBackup();

                return OracleStorageMapper.fromVolumeBackup(

                        source.getTenancyId(),

                        source.getRegion(),

                        backup
                );
            }

            if (source.getResourceType()
                    == OracleStorageType.BOOT_VOLUME) {

                BootVolumeBackup backup =
                        client.createBootVolumeBackup(

                                CreateBootVolumeBackupRequest.builder()

                                        .createBootVolumeBackupDetails(

                                                CreateBootVolumeBackupDetails.builder()

                                                        .bootVolumeId(
                                                                source.getResourceId()
                                                        )

                                                        .displayName(
                                                                request.displayName()
                                                        )

                                                        .type(
                                                                full
                                                                        ? CreateBootVolumeBackupDetails.Type.Full
                                                                        : CreateBootVolumeBackupDetails.Type.Incremental
                                                        )

                                                        .build()
                                        )

                                        .opcRetryToken(retryToken)

                                        .build()

                        ).getBootVolumeBackup();

                return OracleStorageMapper.fromBootVolumeBackup(

                        source.getTenancyId(),

                        source.getRegion(),

                        backup
                );
            }

            throw new IllegalArgumentException(
                    "Unsupported backup source"
            );
        }
    }


    public OracleStorageEntity restoreBackup(

            OracleStorageEntity backup,

            OracleVolumeRestoreRequest request,

            String retryToken) {

        try (BlockstorageClient client = client(backup)) {

            if (backup.getResourceType()
                    == OracleStorageType.BLOCK_VOLUME_BACKUP) {

                var builder = CreateVolumeDetails.builder()

                        .compartmentId(request.compartmentId())

                        .availabilityDomain(request.availabilityDomain())

                        .displayName(request.displayName())

                        .sourceDetails(

                                VolumeSourceFromVolumeBackupDetails.builder()

                                        .id(backup.getResourceId())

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

                        backup.getTenancyId(),

                        backup.getRegion(),

                        volume
                );
            }

            if (backup.getResourceType()
                    == OracleStorageType.BOOT_VOLUME_BACKUP) {

                var builder = CreateBootVolumeDetails.builder()

                        .compartmentId(request.compartmentId())

                        .availabilityDomain(request.availabilityDomain())

                        .displayName(request.displayName())

                        .sourceDetails(

                                BootVolumeSourceFromBootVolumeBackupDetails
                                        .builder()

                                        .id(backup.getResourceId())

                                        .build()
                        );

                if (request.sizeInGBs() != null)
                    builder.sizeInGBs(request.sizeInGBs());

                if (request.vpusPerGB() != null)
                    builder.vpusPerGB(request.vpusPerGB());

                BootVolume volume = client.createBootVolume(

                        CreateBootVolumeRequest.builder()

                                .createBootVolumeDetails(builder.build())

                                .opcRetryToken(retryToken)

                                .build()

                ).getBootVolume();

                return OracleStorageMapper.fromBootVolume(

                        backup.getTenancyId(),

                        backup.getRegion(),

                        volume
                );
            }

            throw new IllegalArgumentException(
                    "Unsupported backup type"
            );
        }
    }
}