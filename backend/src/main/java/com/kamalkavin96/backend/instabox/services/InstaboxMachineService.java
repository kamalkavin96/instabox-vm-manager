package com.kamalkavin96.backend.instabox.services;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.mapper.InstaboxMachineMapper;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxMachineService {

    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;

    public List<InstaboxMachineResponse> getMachineByOrginizationId(String organizationId) {

        InstaboxOrganizationEntity orginization = findOrginizationById(organizationId);
        List<InstaboxMachineEntity> machines = instaboxMachineRepository
                .findByOrganizationId(orginization.getOrganizationId());
        return machines.stream().map(this::toResponse).toList();
    }

    public InstaboxMachineResponse getMachineByMachineId(String machineId) {

        InstaboxMachineEntity machine = instaboxMachineRepository.findByMachineId(machineId)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine not found: " + machineId));
        return toResponse(machine);
    }

    public List<InstaboxMachineResponse> getAllMachines() {

        List<InstaboxMachineEntity> machines = instaboxMachineRepository.findAll();
        return machines.stream().map(this::toResponse).toList();

    }

    public void deleteMachineById(Long id) {
        throw new UnsupportedOperationException("Unimplemented method 'delete'");
    }

    @Transactional
    public void deleteByOrganizationId(String organizationId) {
        instaboxMachineRepository.deleteByOrganizationId(organizationId);
    }

    @Transactional
    public InstaboxMachineEntity upSertMachine(InstaboxMachineEntity instaboxMachineEntity) {
        instaboxMachineRepository
                .findByMachineId(instaboxMachineEntity.getMachineId())
                .ifPresent(existing -> instaboxMachineEntity.setId(existing.getId()));
        instaboxMachineEntity.setSyncedAt(OffsetDateTime.now());
        return instaboxMachineRepository.save(instaboxMachineEntity);
    }

    @Transactional
    public void syncOrganizationMachines(List<Machine> machines) {
        InstaboxMachineMapper.toEntityList(machines).forEach(this::upSertMachine);
    }

    // ###################################################
    // Helper Methods
    // ###################################################

    public InstaboxOrganizationEntity findOrginizationById(String organizationId) {
        return instaboxOrganizationRepository
                .findByOrganizationId(organizationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Organization not found: " + organizationId));
    }

    public InstaboxMachineResponse toResponse(InstaboxMachineEntity m) {
        return InstaboxMachineResponse.builder()
                .id(m.getId())
                .machineId(m.getMachineId())
                .name(m.getName())
                .desiredState(m.getDesiredState())
                .state(m.getState())
                .revision(m.getRevision())
                .operationId(m.getOperationId())
                .templateId(m.getTemplateId())
                .templateVersion(m.getTemplateVersion())
                .templateDigest(m.getTemplateDigest())
                .vcpus(m.getVcpus())
                .memMiB(m.getMemMiB())
                .persistentDiskGiB(m.getPersistentDiskGiB())
                .rootDiskGiB(m.getRootDiskGiB())
                .storageSizeGiB(m.getStorageSizeGiB())
                .storageMountPath(m.getStorageMountPath())
                .storagePersistent(m.getStoragePersistent())
                .storageSynced(m.getStorageSynced())
                .snapshotSeq(m.getSnapshotSeq())
                .runtimeReady(m.getRuntimeReady())
                .processesPreserved(m.getProcessesPreserved())
                .autoSuspendAfterSeconds(m.getAutoSuspendAfterSeconds())
                .maxRunMinutes(m.getMaxRunMinutes())
                .runStartedAt(m.getRunStartedAt())
                .readyAt(m.getReadyAt())
                .cooldownUntil(m.getCooldownUntil())
                .metadata(m.getMetadata())
                .vault(m.getVault())
                .guestUser(m.getGuestUser())
                .organizationId(m.getOrganizationId())
                .free(m.getFree())
                .oomKills(m.getOomKills())
                .machineCreatedAt(m.getMachineCreatedAt())
                .machineUpdatedAt(m.getMachineUpdatedAt())
                .syncedAt(m.getSyncedAt())
                .build();
    }

}
