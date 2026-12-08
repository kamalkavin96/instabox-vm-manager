package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;

import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;

import com.kamalkavin96.backend.instabox.mapper.InstaboxMachineMapper;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationVerificationService {

    private final InstaboxMachinesApiClient machinesApiClient;

    private final InstaboxPortsApiClient portsApiClient;

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationPortService portService;

    // =====================================================
    // RETRIEVE REPLACEMENT MACHINE
    // =====================================================

    public InstaboxMachineEntity getReplacementMachine(
            JobContext context) {

        stateService.assertExecutionOwnership(context);

        String machineId =
                context.requireStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        String apiKey =
                stateService.getApiKey(context);

        var response =
                machinesApiClient.getOrganizationMachines(
                        apiKey);

        if (response == null
                || response.machines() == null) {

            throw new JobEngineException(

                    "PROVIDER_MACHINE_LIST_UNAVAILABLE",

                    "Provider machine list is unavailable");
        }

        var matches = response.machines()

                .stream()

                .filter(machine ->

                        Objects.equals(

                                machineId,

                                machine.machineId()))

                .toList();

        if (matches.size() != 1) {

            throw new JobEngineException(

                    "REPLACEMENT_MACHINE_UNAVAILABLE",

                    "Replacement machine could not be uniquely identified");
        }

        InstaboxMachineEntity replacement =
                InstaboxMachineMapper.toEntity(
                        matches.getFirst());

        if (!Objects.equals(

                replacement.getOrganizationId(),

                context.accountId())) {

            throw new JobEngineException(

                    "REPLACEMENT_ORGANIZATION_MISMATCH",

                    "Replacement machine organization is invalid");
        }

        if (!Boolean.TRUE.equals(
                replacement.getRuntimeReady())) {

            throw new JobEngineException(

                    "REPLACEMENT_MACHINE_NOT_READY",

                    "Replacement machine runtime is not ready");
        }

        return replacement;
    }

    // =====================================================
    // RETRIEVE CURRENT REPLACEMENT PORTS
    // =====================================================

    public List<Port> getReplacementPorts(
            JobContext context) {

        stateService.assertExecutionOwnership(context);

        String machineId =
                context.requireStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        String apiKey =
                stateService.getApiKey(context);

        var response =
                portsApiClient.getSandboxPorts(

                        machineId,

                        apiKey);

        if (response == null
                || response.ports() == null) {

            throw new JobEngineException(

                    "REPLACEMENT_PORTS_UNAVAILABLE",

                    "Replacement port configuration is unavailable");
        }

        if (!Boolean.TRUE.equals(response.enabled())

                && !response.ports().isEmpty()) {

            throw new JobEngineException(

                    "INVALID_REPLACEMENT_PORT_CONFIGURATION",

                    "Replacement port configuration is inconsistent");
        }

        return List.copyOf(
                response.ports());
    }

    // =====================================================
    // VERIFY REQUESTED PORT RESTORATION
    // =====================================================

    public void verifyRestoredPorts(

            JobContext context,

            List<Port> actualPorts) {

        if (!context.getInputBoolean(
                "restorePorts",
                true)) {

            return;
        }

        if (!Boolean.TRUE.equals(

                context.state().get(
                        InstaboxRecreationConstants.PORTS_RESTORED))) {

            throw new JobEngineException(

                    "PORT_RESTORATION_INCOMPLETE",

                    "Requested port restoration is incomplete");
        }

        var originalPorts =
                portService.getOriginalPorts(context);

        for (var original : originalPorts) {

            Port actual =
                    portService

                            .findPort(

                                    actualPorts,

                                    original.portNumber())

                            .orElseThrow(() ->
                                    new JobEngineException(

                                            "RESTORED_PORT_MISSING",

                                            "Required replacement port is missing"));

            portService.verifyPort(

                    original,

                    actual);
        }
    }

    // =====================================================
    // VERIFY SSH AND PACKAGE STEP STATE
    // =====================================================

    public void verifyCompletedPrerequisites(
            JobContext context) {

        if (!Boolean.TRUE.equals(
                context.state().get("machineReady"))) {

            throw new JobEngineException(

                    "MACHINE_READY_STATE_REQUIRED",

                    "Machine readiness has not been verified");
        }

        if (context.getInputBoolean(
                "configureSsh",
                true)

                && !Boolean.TRUE.equals(
                        context.state().get("sshVerified"))) {

            throw new JobEngineException(

                    "SSH_VERIFICATION_REQUIRED",

                    "SSH verification is incomplete");
        }

        Object packages =
                context.input().get("packages");

        if (packages instanceof List<?> requested

                && !requested.isEmpty()

                && !Boolean.TRUE.equals(

                        context.state().get("packagesInstalled"))) {

            throw new JobEngineException(

                    "PACKAGE_INSTALLATION_INCOMPLETE",

                    "Requested package installation is incomplete");
        }
    }
}