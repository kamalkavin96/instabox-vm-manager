package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;

import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;

import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;

import com.kamalkavin96.backend.instabox.jobs.recreation.model.InstaboxPortSnapshot;

import com.kamalkavin96.backend.jobengine.core.JobContext;

import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationPortService {

    private final InstaboxPortsApiClient portsApiClient;

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationLifecycleService lifecycleService;

    // =====================================================
    // GET REPLACEMENT MACHINE ID
    // =====================================================

    public String getReplacementMachineId(
            JobContext context) {

        String machineId =
                stateService.getReplacementMachineId(
                        context);

        String expectedMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        if (machineId == null
                || machineId.isBlank()
                || !Objects.equals(
                        machineId,
                        expectedMachineId)) {

            throw new JobEngineException(
                    "REPLACEMENT_MACHINE_MISMATCH",
                    "Replacement machine identity is invalid");
        }

        return machineId;
    }

    // =====================================================
    // READ ORIGINAL PORT BACKUP
    // =====================================================

    public List<InstaboxPortSnapshot> getOriginalPorts(
            JobContext context) {

        Object value = context.state().get(
                InstaboxRecreationConstants.PORT_CONFIGURATION);

        if (!(value instanceof List<?> ports)) {

            throw new JobEngineException(
                    "PORT_BACKUP_REQUIRED",
                    "Original port configuration is unavailable");
        }

        List<InstaboxPortSnapshot> snapshots =
                new ArrayList<>();

        for (Object item : ports) {

            if (!(item instanceof Map<?, ?> port)) {

                throw new JobEngineException(
                        "INVALID_PORT_BACKUP",
                        "Invalid port backup entry");
            }

            InstaboxPortSnapshot snapshot =
                    new InstaboxPortSnapshot(

                            readString(port, "oldPortId"),

                            readPortNumber(port.get("port")),

                            readString(port, "name"),

                            readString(port, "protocol"),

                            readString(port, "access")
                    );

            validateSnapshot(snapshot);

            snapshots.add(snapshot);
        }

        validateDuplicatePorts(snapshots);

        return List.copyOf(snapshots);
    }

    // =====================================================
    // GET CURRENT REPLACEMENT PORTS
    // =====================================================

    public List<Port> getReplacementPorts(
            JobContext context) {

        String machineId =
                getReplacementMachineId(context);

        String apiKey =
                stateService.getApiKey(context);

        var response =
                portsApiClient.getSandboxPorts(
                        machineId,
                        apiKey);

        if (response == null
                || response.ports() == null) {

            throw new JobEngineException(
                    "PORT_LIST_UNAVAILABLE",
                    "Replacement machine ports are unavailable");
        }

        if (!Boolean.TRUE.equals(response.enabled())) {

            throw new JobEngineException(
                    "MACHINE_PORTS_DISABLED",
                    "Port exposure is disabled on replacement machine");
        }

        for (Port port : response.ports()) {

            if (port == null
                    || port.portNumber() == null
                    || port.portId() == null
                    || port.portId().isBlank()) {

                throw new JobEngineException(
                        "INVALID_PROVIDER_PORT_RESPONSE",
                        "Provider returned an invalid port");
            }

            if (port.machineId() != null
                    && !machineId.equals(port.machineId())) {

                throw new JobEngineException(
                        "PORT_MACHINE_MISMATCH",
                        "Port belongs to a different machine");
            }
        }

        return List.copyOf(response.ports());
    }

    // =====================================================
    // FIND PORT BY NUMBER
    // =====================================================

    public Optional<Port> findPort(
            List<Port> existingPorts,
            Integer portNumber) {

        List<Port> matches = existingPorts

                .stream()

                .filter(port ->
                        Objects.equals(
                                port.portNumber(),
                                portNumber))

                .toList();

        if (matches.size() > 1) {

            throw new JobEngineException(
                    "DUPLICATE_PROVIDER_PORT",
                    "Multiple provider ports exist for port "
                            + portNumber);
        }

        return matches.stream().findFirst();
    }

    // =====================================================
    // VERIFY PORT CONFIGURATION
    // =====================================================

    public void verifyPort(
            InstaboxPortSnapshot expected,
            Port actual) {

        if (!Objects.equals(
                expected.portNumber(),
                actual.portNumber())) {

            throw new JobEngineException(
                    "PORT_NUMBER_MISMATCH",
                    "Restored port number does not match");
        }

        if (!Objects.equals(
                expected.portName(),
                actual.portName())) {

            throw new JobEngineException(
                    "PORT_NAME_MISMATCH",
                    "Restored port name does not match");
        }

        if (!equalsIgnoreCase(
                expected.protocol(),
                actual.protocol())) {

            throw new JobEngineException(
                    "PORT_PROTOCOL_MISMATCH",
                    "Restored port protocol does not match");
        }

        if (!equalsIgnoreCase(
                expected.access(),
                actual.access())) {

            throw new JobEngineException(
                    "PORT_ACCESS_MISMATCH",
                    "Restored port access does not match");
        }

        if (actual.url() == null
                || actual.url().isBlank()) {

            throw new JobEngineException(
                    "PORT_URL_UNAVAILABLE",
                    "Restored port URL is unavailable");
        }

        if (actual.expiresAt() != null
                && !actual.expiresAt().isAfter(
                        java.time.OffsetDateTime.now())) {

            throw new JobEngineException(
                    "PORT_URL_EXPIRED",
                    "Restored port URL has expired");
        }
    }

    // =====================================================
    // CHECK PROVIDER PORT CREATION CONTRACT
    // =====================================================

    public boolean isPortCreationContractVerified() {

        /*
         * Existing AddMachinePortRequest supports:
         *
         * port
         * name
         * rotateToken
         *
         * It does not support protocol or access.
         *
         * Verify provider defaults and security behavior
         * before enabling automatic port creation.
         */

        return false;
    }

    // =====================================================
    // CREATE MISSING PORT
    // =====================================================

    public void createPort(
            JobContext context,
            InstaboxPortSnapshot snapshot) {

        stateService.assertExecutionOwnership(context);

        lifecycleService.assertDestructiveOperationAllowed(
                context);

        validateSnapshot(snapshot);

        if (!isPortCreationContractVerified()) {

            throw new JobEngineException(
                    "PORT_CREATION_CONTRACT_NOT_VERIFIED",
                    "Automatic port creation is not verified");
        }

        String machineId =
                getReplacementMachineId(context);

        String apiKey =
                stateService.getApiKey(context);

        AddMachinePortRequest request =
                new AddMachinePortRequest();

        request.setPort(
                snapshot.portNumber().longValue());

        request.setName(
                snapshot.portName());

        request.setRotateToken(false);

        portsApiClient.addMachinePort(

                machineId,

                apiKey,

                request);
    }

    // =====================================================
    // BUILD RESTORED PORT MAPPING
    // =====================================================

    public Map<String, Object> createPortMapping(
            InstaboxPortSnapshot original,
            Port replacement) {

        verifyPort(
                original,
                replacement);

        Map<String, Object> mapping =
                new LinkedHashMap<>();

        mapping.put(
                "oldPortId",
                original.oldPortId());

        mapping.put(
                "newPortId",
                replacement.portId());

        mapping.put(
                "portNumber",
                replacement.portNumber());

        mapping.put(
                "portName",
                replacement.portName());

        mapping.put(
                "protocol",
                replacement.protocol());

        mapping.put(
                "access",
                replacement.access());

        mapping.put(
                "urlAvailable",
                true);

        if (replacement.expiresAt() != null) {

            mapping.put(
                    "expiresAt",
                    replacement.expiresAt().toString());
        }

        return mapping;
    }

    // =====================================================
    // VALIDATE ORIGINAL PORT SNAPSHOT
    // =====================================================

    private void validateSnapshot(
            InstaboxPortSnapshot snapshot) {

        if (snapshot.oldPortId() == null
                || snapshot.oldPortId().isBlank()) {

            throw new JobEngineException(
                    "INVALID_ORIGINAL_PORT_ID",
                    "Original port ID is required");
        }

        if (snapshot.protocol() == null
                || snapshot.protocol().isBlank()) {

            throw new JobEngineException(
                    "PORT_PROTOCOL_REQUIRED",
                    "Original port protocol is required");
        }

        if (snapshot.access() == null
                || snapshot.access().isBlank()) {

            throw new JobEngineException(
                    "PORT_ACCESS_REQUIRED",
                    "Original port access is required");
        }
    }

    // =====================================================
    // VALIDATE DUPLICATE PORT NUMBERS
    // =====================================================

    private void validateDuplicatePorts(
            List<InstaboxPortSnapshot> snapshots) {

        var numbers =
                new java.util.HashSet<Integer>();

        for (InstaboxPortSnapshot snapshot : snapshots) {

            if (!numbers.add(
                    snapshot.portNumber())) {

                throw new JobEngineException(
                        "DUPLICATE_ORIGINAL_PORT",
                        "Duplicate port in original configuration: "
                                + snapshot.portNumber());
            }
        }
    }

    // =====================================================
    // READ PORT NUMBER
    // =====================================================

    private Integer readPortNumber(Object value) {

        if (value == null) {

            throw new JobEngineException(
                    "PORT_NUMBER_REQUIRED",
                    "Port number is required");
        }

        try {

            return Integer.valueOf(value.toString());

        } catch (NumberFormatException exception) {

            throw new JobEngineException(
                    "INVALID_PORT_NUMBER",
                    "Invalid port number in backup");
        }
    }

    // =====================================================
    // READ STRING
    // =====================================================

    private String readString(
            Map<?, ?> source,
            String key) {

        Object value = source.get(key);

        return value == null
                ? null
                : value.toString();
    }

    // =====================================================
    // NULL-SAFE COMPARISON
    // =====================================================

    private boolean equalsIgnoreCase(
            String first,
            String second) {

        return first != null
                && second != null
                && first.equalsIgnoreCase(second);
    }
}