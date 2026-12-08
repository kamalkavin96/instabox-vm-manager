package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxPortsEntity;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;

import com.kamalkavin96.backend.instabox.mapper.InstaboxMachineMapper;

import com.kamalkavin96.backend.instabox.repository.InstaBoxSftpConfigRepository;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSshConfigRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxPortsRepository;

import com.kamalkavin96.backend.instabox.services.InstaboxSynchronizationGuard;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationDatabaseService {

    private final InstaboxMachineRepository machineRepository;

    private final InstaboxPortsRepository portsRepository;

    private final InstaBoxSshConfigRepository sshConfigRepository;

    private final InstaBoxSftpConfigRepository sftpConfigRepository;

    private final InstaboxSynchronizationGuard synchronizationGuard;

    private final InstaboxRecreationStateService stateService;

    // =====================================================
    // REPLACE MACHINE DATABASE RECORD
    // =====================================================

    @Transactional
    public Long replaceMachine(

            JobContext context,

            InstaboxMachineEntity replacement,

            List<Port> replacementPorts) {

        // Lock order: organization -> machine.

        synchronizationGuard.lockOrganization(
                context.accountId());

        stateService.assertExecutionOwnership(context);

        Long internalMachineId =
                Long.valueOf(context.resourceId());

        InstaboxMachineEntity target =
                machineRepository

                        .findByIdForUpdate(internalMachineId)

                        .orElseThrow(() ->
                                new JobEngineException(

                                        "MACHINE_NOT_FOUND",

                                        "Original machine record is unavailable"));

        validateOwnership(context, target);

        String oldMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        String newMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        validateReplacement(

                context,

                replacement,

                oldMachineId,

                newMachineId);

        validatePorts(
                newMachineId,
                replacementPorts);

        // =================================================
        // IDEMPOTENT DATABASE REPLACEMENT
        // =================================================

        boolean alreadyReplaced =

                Objects.equals(
                        target.getMachineId(),
                        newMachineId)

                && Objects.equals(
                        target.getPreviousMachineId(),
                        oldMachineId);

        if (!alreadyReplaced) {

            if (!Objects.equals(

                    target.getMachineId(),

                    oldMachineId)) {

                throw new JobEngineException(

                        "MACHINE_IDENTITY_CHANGED",

                        "Original machine identity has changed");
            }

            if (!Objects.equals(

                    target.getReplacementMachineId(),

                    newMachineId)) {

                throw new JobEngineException(

                        "REPLACEMENT_ID_MISMATCH",

                        "Replacement machine identity is not registered");
            }

            var duplicate =
                    machineRepository.findByMachineId(
                            newMachineId);

            if (duplicate.isPresent()

                    && !Objects.equals(

                            duplicate.get().getId(),

                            target.getId())) {

                throw new JobEngineException(

                        "REPLACEMENT_MACHINE_CONFLICT",

                        "Replacement machine already has another database record");
            }

            if (target.getGeneration() == null
                    || target.getGeneration() < 1) {

                throw new JobEngineException(

                        "INVALID_MACHINE_GENERATION",

                        "Machine generation must be initialized");
            }

            target.setPreviousMachineId(
                    oldMachineId);

            target.setMachineId(
                    newMachineId);

            target.setGeneration(

                    Math.addExact(
                            target.getGeneration(),
                            1L));
        }

        // =================================================
        // UPDATE PROVIDER FIELDS
        // =================================================

        InstaboxMachineMapper.updateProviderFields(

                target,

                replacement);

        target.setReplacementMachineId(
                newMachineId);

        target.setRecreationStatus(
                InstaboxRecreationStatus.UPDATING_DATABASE);

        target.setRecreationError(null);

        target.setSyncedAt(
                OffsetDateTime.now());

        machineRepository.saveAndFlush(target);

        // =================================================
        // REPLACE PORT RECORDS
        // =================================================

        replacePortRecords(

                oldMachineId,

                newMachineId,

                replacementPorts);

        // =================================================
        // REMOVE OBSOLETE CREDENTIAL RECORDS
        // =================================================

        sshConfigRepository.deleteByMachineId(
                oldMachineId);

        sftpConfigRepository.deleteByMachineId(
                oldMachineId);

        // Do not copy old credentials to the new machine.
        // Replacement SSH/SFTP records are retained.

        stateService.assertExecutionOwnership(context);

        return target.getGeneration();
    }

    // =====================================================
    // REPLACE PORT DATABASE RECORDS
    // =====================================================

    private void replacePortRecords(

            String oldMachineId,

            String newMachineId,

            List<Port> replacementPorts) {

        portsRepository.deleteByMachineId(
                oldMachineId);

        portsRepository.deleteByMachineId(
                newMachineId);

        portsRepository.flush();

        List<InstaboxPortsEntity> entities =
                replacementPorts

                        .stream()

                        .map(port ->
                                toPortEntity(
                                        newMachineId,
                                        port))

                        .toList();

        portsRepository.saveAll(entities);

        portsRepository.flush();
    }

    // =====================================================
    // PORT MAPPING
    // =====================================================

    private InstaboxPortsEntity toPortEntity(

            String machineId,

            Port port) {

        InstaboxPortsEntity entity =
                new InstaboxPortsEntity();

        entity.setMachineId(machineId);

        entity.setPortId(port.portId());

        entity.setPortNumber(port.portNumber());

        entity.setPortName(port.portName());

        entity.setProtocol(port.protocol());

        entity.setAccess(port.access());

        entity.setUrl(port.url());

        entity.setCreatedAt(port.createdAt());

        entity.setExpiresAt(port.expiresAt());

        return entity;
    }

    // =====================================================
    // VALIDATE REPLACEMENT MACHINE
    // =====================================================

    private void validateReplacement(

            JobContext context,

            InstaboxMachineEntity replacement,

            String oldMachineId,

            String newMachineId) {

        if (Objects.equals(oldMachineId, newMachineId)) {

            throw new JobEngineException(

                    "INVALID_REPLACEMENT_ID",

                    "Replacement machine must have a different ID");
        }

        if (replacement == null

                || !Objects.equals(

                        replacement.getMachineId(),

                        newMachineId)) {

            throw new JobEngineException(

                    "INVALID_REPLACEMENT_MACHINE",

                    "Replacement machine identity is invalid");
        }

        if (!Objects.equals(

                replacement.getOrganizationId(),

                context.accountId())) {

            throw new JobEngineException(

                    "REPLACEMENT_ORGANIZATION_MISMATCH",

                    "Replacement machine belongs to another organization");
        }

        if (!Boolean.TRUE.equals(
                replacement.getRuntimeReady())) {

            throw new JobEngineException(

                    "REPLACEMENT_MACHINE_NOT_READY",

                    "Replacement machine runtime is not ready");
        }
    }

    // =====================================================
    // VALIDATE JOB OWNERSHIP
    // =====================================================

    private void validateOwnership(

            JobContext context,

            InstaboxMachineEntity machine) {

        if (!Objects.equals(

                machine.getOrganizationId(),

                context.accountId())) {

            throw new JobEngineException(

                    "MACHINE_ORGANIZATION_MISMATCH",

                    "Machine organization does not match job");
        }

        if (!Objects.equals(

                machine.getActiveJobId(),

                context.jobId())) {

            throw new JobEngineException(

                    "RECREATION_OWNERSHIP_LOST",

                    "Machine is not owned by this recreation job");
        }
    }

    // =====================================================
    // VALIDATE REPLACEMENT PORTS
    // =====================================================

    private void validatePorts(

            String machineId,

            List<Port> ports) {

        if (ports == null) {

            throw new JobEngineException(

                    "REPLACEMENT_PORTS_UNAVAILABLE",

                    "Replacement port configuration is unavailable");
        }

        Set<String> portIds = new HashSet<>();

        for (Port port : ports) {

            if (port == null

                    || port.portId() == null

                    || port.portId().isBlank()

                    || port.portNumber() == null

                    || port.portNumber() < 1

                    || port.portNumber() > 65535) {

                throw new JobEngineException(

                        "INVALID_REPLACEMENT_PORT",

                        "Replacement port configuration is invalid");
            }

            if (port.machineId() != null

                    && !Objects.equals(

                            machineId,

                            port.machineId())) {

                throw new JobEngineException(

                        "PORT_MACHINE_MISMATCH",

                        "Replacement port belongs to another machine");
            }

            if (!portIds.add(port.portId())) {

                throw new JobEngineException(

                        "DUPLICATE_REPLACEMENT_PORT",

                        "Duplicate replacement port ID");
            }
        }
    }
}