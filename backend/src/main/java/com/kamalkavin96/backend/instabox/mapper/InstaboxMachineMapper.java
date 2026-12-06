package com.kamalkavin96.backend.instabox.mapper;

import java.util.List;

import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;

public final class InstaboxMachineMapper {

    private InstaboxMachineMapper() {
    }

    public static InstaboxMachineEntity toEntity(Machine machine) {

        InstaboxMachineEntity entity = new InstaboxMachineEntity();

        entity.setMachineId(machine.machineId());
        entity.setName(machine.name());
        entity.setDesiredState(machine.desiredState());
        entity.setState(machine.state());
        entity.setRevision(machine.revision());
        entity.setOperationId(machine.operationId());

        // Template
        if (machine.template() != null) {
            entity.setTemplateId(machine.template().id());
            entity.setTemplateVersion(machine.template().version());
            entity.setTemplateDigest(machine.template().digest());
        }
        // Specification
        if (machine.spec() != null) {
            entity.setVcpus(machine.spec().vcpus());
            entity.setMemMiB(machine.spec().memMiB());
            entity.setPersistentDiskGiB(machine.spec().persistentDiskGiB());
            entity.setRootDiskGiB(machine.spec().rootDiskGiB());
        }
        // Storage
        if (machine.storage() != null) {
            entity.setStorageSizeGiB(machine.storage().sizeGiB());
            entity.setStorageMountPath(machine.storage().mountPath());
            entity.setStoragePersistent(machine.storage().persistent());
            entity.setStorageSynced(machine.storage().synced());
            entity.setSnapshotSeq(machine.storage().snapshotSeq());
        }
        // Runtime
        if (machine.runtime() != null) {
            entity.setRuntimeReady(machine.runtime().ready());
            entity.setProcessesPreserved(machine.runtime().processesPreserved());
        }
        // Lifecycle
        entity.setAutoSuspendAfterSeconds(machine.autoSuspendAfterSeconds());
        entity.setMaxRunMinutes(machine.maxRunMinutes());
        entity.setRunStartedAt(machine.runStartedAt());
        entity.setReadyAt(machine.readyAt());
        entity.setCooldownUntil(machine.cooldownUntil());
        // Additional details
        entity.setMetadata(machine.metadata());
        entity.setVault(machine.vault());
        entity.setGuestUser(machine.guestUser());
        entity.setOrganizationId(machine.orgId());
        entity.setFree(machine.free());
        entity.setOomKills(machine.oomKills() == null ? null : Math.toIntExact(machine.oomKills()));
        // Timestamps
        entity.setMachineCreatedAt(machine.createdAt());
        entity.setMachineUpdatedAt(machine.updatedAt());
        return entity;
    }

    public static List<InstaboxMachineEntity> toEntityList(List<Machine> machines) {

        if (machines == null || machines.isEmpty()) {
            return List.of();
        }
        return machines.stream().map(InstaboxMachineMapper::toEntity).toList();
    }
}
