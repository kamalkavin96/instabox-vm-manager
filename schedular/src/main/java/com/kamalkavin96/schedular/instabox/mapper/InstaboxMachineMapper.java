package com.kamalkavin96.schedular.instabox.mapper;

import com.kamalkavin96.schedular.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.schedular.instabox.entity.InstaboxMachineEntity;

import java.util.List;
import java.util.HashSet;
import java.util.Set;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.BeanWrapperImpl;

public final class InstaboxMachineMapper {
    private InstaboxMachineMapper() {}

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

    /**
     * The provider detail response may omit optional sections. Retain the
     * stored optional inventory in that case, but clear volatile lifecycle
     * values when absent so a stale operation/cooldown cannot appear active.
     * Never overwrite the local row identity or organization.
     */
    public static void mergeRemote(InstaboxMachineEntity existing, Machine remote) {
        var mapped = toEntity(remote);
        var wrapper = new BeanWrapperImpl(mapped);
        Set<String> ignored = new HashSet<>(Set.of("class", "id", "machineId", "organizationId", "syncedAt"));
        for (var descriptor : wrapper.getPropertyDescriptors()) {
            String property = descriptor.getName();
            if (wrapper.isReadableProperty(property) && wrapper.getPropertyValue(property) == null)
                ignored.add(property);
        }
        BeanUtils.copyProperties(mapped, existing, ignored.toArray(String[]::new));
        existing.setDesiredState(remote.desiredState());
        existing.setOperationId(remote.operationId());
        existing.setCooldownUntil(remote.cooldownUntil());
        existing.setRunStartedAt(remote.runStartedAt());
        existing.setReadyAt(remote.readyAt());
        existing.setRuntimeReady(remote.runtime() == null ? null : remote.runtime().ready());
        existing.setProcessesPreserved(remote.runtime() == null ? null : remote.runtime().processesPreserved());
    }

    public static List<InstaboxMachineEntity> toEntityList(List<Machine> machines) {
        if (machines == null || machines.isEmpty()) {
            return List.of();
        }
        return machines.stream().map(InstaboxMachineMapper::toEntity).toList();
    }
}
