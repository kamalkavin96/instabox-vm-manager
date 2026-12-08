package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationBackupService {

    private static final int BACKUP_VERSION = 1;

    private final InstaboxRecreationStateService stateService;

    private final InstaboxPortsApiClient portsApiClient;

    // =====================================================
    // CREATE CONFIGURATION BACKUP
    // =====================================================

    public Map<String, Object> createBackup(
            JobContext context) {

        stateService.assertExecutionOwnership(context);

        InstaboxMachineEntity machine =
                stateService.getMachine(context);

        validateMachine(context, machine);

        context.logger().info(
                "Creating machine configuration backup");

        Map<String, Object> backup =
                new LinkedHashMap<>();

        // =================================================
        // BACKUP METADATA
        // =================================================

        backup.put(
                "backupVersion",
                BACKUP_VERSION);

        backup.put(
                "backupCreatedAt",
                Instant.now().toString());

        backup.put(
                InstaboxRecreationConstants.INTERNAL_MACHINE_ID,
                machine.getId());

        backup.put(
                InstaboxRecreationConstants.OLD_MACHINE_ID,
                machine.getMachineId());

        backup.put(
                InstaboxRecreationConstants.ORGANIZATION_ID,
                machine.getOrganizationId());

        backup.put(
                InstaboxRecreationConstants.MACHINE_NAME,
                machine.getName());

        // =================================================
        // MACHINE CONFIGURATION BACKUP
        // =================================================

        Map<String, Object> machineConfiguration =
                createMachineConfiguration(machine);

        backup.put(
                InstaboxRecreationConstants.MACHINE_CONFIGURATION,
                machineConfiguration);

        // =================================================
        // LIVE PORT CONFIGURATION BACKUP
        // =================================================

        List<Map<String, Object>> portConfiguration =
                createPortConfiguration(
                        context,
                        machine.getMachineId());

        backup.put(
                InstaboxRecreationConstants.PORT_CONFIGURATION,
                portConfiguration);

        backup.put(
                "originalPortCount",
                portConfiguration.size());

        // =================================================
        // RECREATION OPTIONS
        // =================================================

        backup.put(
                "configureSsh",
                context.getInputBoolean(
                        "configureSsh",
                        true));

        backup.put(
                "restorePorts",
                context.getInputBoolean(
                        "restorePorts",
                        true));

        // =================================================
        // LINUX PACKAGE CONFIGURATION
        // =================================================

        backup.put(
                InstaboxRecreationConstants.PACKAGES,
                context.input().getOrDefault(
                        InstaboxRecreationConstants.PACKAGES,
                        List.of()));

        // =================================================
        // FINAL EXECUTION OWNERSHIP CHECK
        // =================================================

        stateService.assertExecutionOwnership(context);

        context.logger().info(
                "Machine configuration backup prepared");

        context.logger().info(
                "Original machine port count: "
                        + portConfiguration.size());

        return backup;
    }

    // =====================================================
    // VALIDATE MACHINE IDENTITY
    // =====================================================

    private void validateMachine(
            JobContext context,
            InstaboxMachineEntity machine) {

        if (machine == null) {

            throw new JobEngineException(
                    "MACHINE_NOT_FOUND",
                    "Machine configuration is unavailable");
        }

        if (machine.getId() == null
                || machine.getId() <= 0) {

            throw new JobEngineException(
                    "INVALID_INTERNAL_MACHINE_ID",
                    "Internal machine ID is invalid");
        }

        if (!Objects.equals(
                String.valueOf(machine.getId()),
                context.resourceId())) {

            throw new JobEngineException(
                    "INTERNAL_MACHINE_ID_MISMATCH",
                    "Machine identity does not match job resource");
        }

        if (machine.getMachineId() == null
                || machine.getMachineId().isBlank()) {

            throw new JobEngineException(
                    "INVALID_MACHINE_ID",
                    "Provider machine ID is required");
        }

        if (machine.getOrganizationId() == null
                || machine.getOrganizationId().isBlank()) {

            throw new JobEngineException(
                    "INVALID_ORGANIZATION_ID",
                    "Machine organization ID is required");
        }

        if (!Objects.equals(
                machine.getOrganizationId(),
                context.accountId())) {

            throw new JobEngineException(
                    "MACHINE_ORGANIZATION_MISMATCH",
                    "Machine organization does not match job organization");
        }

        if (machine.getName() == null
                || machine.getName().isBlank()) {

            throw new JobEngineException(
                    "MACHINE_NAME_REQUIRED",
                    "Machine name is required");
        }

        String expectedMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        if (!Objects.equals(
                machine.getMachineId(),
                expectedMachineId)) {

            throw new JobEngineException(
                    "MACHINE_IDENTITY_CHANGED",
                    "Machine identity changed before configuration backup");
        }
    }

    // =====================================================
    // MACHINE CONFIGURATION
    // =====================================================

    private Map<String, Object> createMachineConfiguration(
            InstaboxMachineEntity machine) {

        Map<String, Object> config =
                new LinkedHashMap<>();

        // =================================================
        // MACHINE IDENTITY
        // =================================================

        put(
                config,
                "name",
                machine.getName());

        // =================================================
        // TEMPLATE CONFIGURATION
        // =================================================

        put(
                config,
                "templateId",
                machine.getTemplateId());

        put(
                config,
                "templateVersion",
                machine.getTemplateVersion());

        put(
                config,
                "templateDigest",
                machine.getTemplateDigest());

        // =================================================
        // COMPUTE CONFIGURATION
        // =================================================

        put(
                config,
                "vcpus",
                machine.getVcpus());

        put(
                config,
                "memMiB",
                machine.getMemMiB());

        // =================================================
        // DISK CONFIGURATION
        // =================================================

        put(
                config,
                "persistentDiskGiB",
                machine.getPersistentDiskGiB());

        put(
                config,
                "rootDiskGiB",
                machine.getRootDiskGiB());

        // =================================================
        // STORAGE CONFIGURATION
        // =================================================

        put(
                config,
                "storageSizeGiB",
                machine.getStorageSizeGiB());

        put(
                config,
                "storageMountPath",
                machine.getStorageMountPath());

        put(
                config,
                "storagePersistent",
                machine.getStoragePersistent());

        // =================================================
        // MACHINE LIFECYCLE CONFIGURATION
        // =================================================

        put(
                config,
                "autoSuspendAfterSeconds",
                machine.getAutoSuspendAfterSeconds());

        put(
                config,
                "maxRunMinutes",
                machine.getMaxRunMinutes());

        put(
                config,
                "desiredState",
                machine.getDesiredState());

        // =================================================
        // MACHINE USER CONFIGURATION
        // =================================================

        put(
                config,
                "guestUser",
                machine.getGuestUser());

        // =================================================
        // PROVIDER PLAN CONFIGURATION
        // =================================================

        put(
                config,
                "free",
                machine.getFree());

        put(
                config,
                "vault",
                machine.getVault());

        return config;
    }

    // =====================================================
    // LIVE PORT CONFIGURATION
    // =====================================================

    private List<Map<String, Object>> createPortConfiguration(
            JobContext context,
            String machineId) {

        stateService.assertExecutionOwnership(context);

        String apiKey =
                stateService.getApiKey(context);

        context.logger().info(
                "Retrieving live machine port configuration");

        var response =
                portsApiClient.getSandboxPorts(
                        machineId,
                        apiKey);

        // =================================================
        // VALIDATE PROVIDER RESPONSE
        // =================================================

        if (response == null
                || response.ports() == null) {

            throw new JobEngineException(
                    "PORT_BACKUP_FAILED",
                    "Unable to retrieve original machine ports");
        }

        if (!Boolean.TRUE.equals(response.enabled())
                && !response.ports().isEmpty()) {

            throw new JobEngineException(
                    "PORT_CONFIGURATION_INCONSISTENT",
                    "Provider port configuration is inconsistent");
        }

        // =================================================
        // NO PORTS CONFIGURED
        // =================================================

        if (response.ports().isEmpty()) {

            context.logger().info(
                    "Original machine has no configured ports");

            return List.of();
        }

        // =================================================
        // VALIDATE PORT IDENTITIES
        // =================================================

        Set<String> portIds =
                new HashSet<>();

        Set<Integer> portNumbers =
                new HashSet<>();

        for (Port port : response.ports()) {

            validatePort(
                    machineId,
                    port);

            if (!portIds.add(port.portId())) {

                throw new JobEngineException(
                        "DUPLICATE_PORT_ID",
                        "Duplicate port ID in provider response");
            }

            if (!portNumbers.add(port.portNumber())) {

                throw new JobEngineException(
                        "DUPLICATE_PORT_NUMBER",
                        "Duplicate port number in provider response: "
                                + port.portNumber());
            }
        }

        // =================================================
        // CREATE PORT SNAPSHOTS
        // =================================================

        return response.ports()

                .stream()

                .map(this::createPortSnapshot)

                .toList();
    }

    // =====================================================
    // VALIDATE PROVIDER PORT
    // =====================================================

    private void validatePort(
            String machineId,
            Port port) {

        if (port == null) {

            throw new JobEngineException(
                    "INVALID_PROVIDER_PORT",
                    "Provider returned an invalid port");
        }

        // =================================================
        // PORT ID
        // =================================================

        if (port.portId() == null
                || port.portId().isBlank()) {

            throw new JobEngineException(
                    "PORT_ID_REQUIRED",
                    "Provider port ID is required");
        }

        // =================================================
        // MACHINE ID
        // =================================================

        if (port.machineId() != null
                && !Objects.equals(
                        machineId,
                        port.machineId())) {

            throw new JobEngineException(
                    "PORT_MACHINE_MISMATCH",
                    "Provider port belongs to a different machine");
        }

        // =================================================
        // PORT NUMBER
        // =================================================

        if (port.portNumber() == null
                || port.portNumber() < 1
                || port.portNumber() > 65535) {

            throw new JobEngineException(
                    "INVALID_PORT_NUMBER",
                    "Provider returned an invalid port number");
        }

        // =================================================
        // PORT NAME
        // =================================================

        if (port.portName() == null
                || port.portName().isBlank()) {

            throw new JobEngineException(
                    "PORT_NAME_REQUIRED",
                    "Port name is required for restoration");
        }

        // =================================================
        // PORT PROTOCOL
        // =================================================

        if (port.protocol() == null
                || port.protocol().isBlank()) {

            throw new JobEngineException(
                    "PORT_PROTOCOL_REQUIRED",
                    "Port protocol is required for restoration");
        }

        // =================================================
        // PORT ACCESS
        // =================================================

        if (port.access() == null
                || port.access().isBlank()) {

            throw new JobEngineException(
                    "PORT_ACCESS_REQUIRED",
                    "Port access configuration is required");
        }
    }

    // =====================================================
    // CREATE PORT SNAPSHOT
    // =====================================================

    private Map<String, Object> createPortSnapshot(
            Port port) {

        Map<String, Object> config =
                new LinkedHashMap<>();

        put(
                config,
                "oldPortId",
                port.portId());

        put(
                config,
                "name",
                port.portName());

        put(
                config,
                "port",
                port.portNumber());

        put(
                config,
                "protocol",
                port.protocol());

        put(
                config,
                "access",
                port.access());

        /*
         * Do not include:
         *
         * - Port URL
         * - Port access token
         * - Organization API key
         * - SSH private key
         * - SFTP credentials
         *
         * Job context, logs and SSE events must not
         * contain authentication credentials.
         */

        return config;
    }

    // =====================================================
    // NULL-SAFE MAP INSERTION
    // =====================================================

    private void put(
            Map<String, Object> map,
            String key,
            Object value) {

        if (value != null) {

            map.put(
                    key,
                    value);
        }
    }
}