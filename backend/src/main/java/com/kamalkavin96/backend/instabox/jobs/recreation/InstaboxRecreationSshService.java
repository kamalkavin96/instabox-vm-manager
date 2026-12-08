package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSshConfigEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSshConfigRepository;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.dto.request.SshCommandRequest;
import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;
import com.kamalkavin96.backend.ssh.dto.response.SshCommandResult;
import com.kamalkavin96.backend.ssh.dto.response.SshConnectionStatusDto;
import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;
import com.kamalkavin96.backend.ssh.enums.SshAuthType;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.service.SshCommandService;
import com.kamalkavin96.backend.ssh.service.SshConnectionService;
import com.kamalkavin96.backend.ssh.service.SshRegistrationService;
import com.kamalkavin96.backend.ssh.service.SshStatusService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationSshService {

    private final InstaboxRecreationSshProperties properties;

    private final InstaboxRecreationStateService stateService;

    private final InstaBoxSshConfigRepository sshConfigRepository;

    private final SshConnectionRegistry connectionRegistry;

    private final SshRegistrationService registrationService;

    private final SshConnectionService connectionService;

    private final SshStatusService statusService;

    private final SshCommandService commandService;

    private final SshManagerProperties sshManagerProperties;

    // =====================================================
    // SSH FEATURE VALIDATION
    // =====================================================

    public void validateConfiguration() {

        if (!properties.isEnabled()) {

            throw new JobEngineException(
                    "RECREATION_SSH_DISABLED",
                    "Machine recreation SSH integration is disabled");
        }

        if (!sshManagerProperties.isEnabled()) {

            throw new JobEngineException(
                    "SSH_MANAGER_DISABLED",
                    "SSH Manager is disabled");
        }

        validateReadableFile(
                properties.getPrivateKeyPath(),
                "SSH private key");

        validateReadableFile(
                properties.getKnownHostsPath(),
                "SSH known hosts");
    }

    // =====================================================
    // REGISTER AND CONNECT
    // =====================================================

    public synchronized SshConnectionStatusDto ensureConnection(
            JobContext context) {

        validateConfiguration();

        stateService.assertExecutionOwnership(context);

        String machineId =
                requireReplacementMachineId(context);

        InstaBoxSshConfigEntity config =
                requireSshConfiguration(machineId);

        validateEndpoint(config);

        if (connectionRegistry.contains(machineId)) {

            validateRegisteredConnection(
                    machineId,
                    config);

            SshConnectionStatusDto status =
                    statusService.getStatus(machineId);

            if (status.connected()
                    || status.connecting()) {

                return status;
            }

            if (status.nextRetryAt() != null
                    && status.nextRetryAt()
                            .isAfter(Instant.now())) {

                return status;
            }

            return connectionService.connect(machineId);
        }

        SshConnectionDto request =
                SshConnectionDto.builder()

                        .vmId(machineId)

                        .vmName(context.resourceName() == null
                                ? machineId
                                : context.resourceName())

                        .provider("instabox")

                        .organizationId(context.accountId())

                        .host(config.getHost())

                        .port(config.getPort())

                        .username(config.getUsername())

                        .authType(SshAuthType.PUBLIC_KEY)

                        .privateKeyPath(
                                properties.getPrivateKeyPath())

                        .hostKeyVerification(
                                HostKeyVerificationType.KNOWN_HOSTS)

                        .knownHostsPath(
                                properties.getKnownHostsPath())

                        .connectTimeoutMs(
                                properties.getConnectTimeoutMs())

                        .socketTimeoutMs(
                                properties.getSocketTimeoutMs())

                        .commandTimeoutMs(
                                properties.getVerificationTimeoutMs())

                        .keepAliveIntervalSeconds(30)

                        .autoReconnect(true)

                        .enabled(true)

                        .persistentShell(false)

                        .maxRetryAttempts(10)

                        .initialRetryDelayMs(5000)

                        .maxRetryDelayMs(60000)

                        .maxOutputBytes(1048576)

                        .build();

        return registrationService.registerAndConnect(
                request);
    }

    // =====================================================
    // VERIFY SSH CONNECTION
    // =====================================================

    public boolean verifyConnection(
            JobContext context) throws IOException {

        SshCommandResult result = execute(

                context,

                "printf '%s' 'INSTABOX_SSH_READY'",

                properties.getVerificationTimeoutMs());

        return isSuccessful(result)

                && "INSTABOX_SSH_READY".equals(
                        result.stdout() == null
                                ? ""
                                : result.stdout().trim());
    }

    // =====================================================
    // EXECUTE INDEPENDENT COMMAND
    // =====================================================

    public SshCommandResult execute(
            JobContext context,
            String command,
            int requestedTimeoutMs) throws IOException {

        stateService.assertExecutionOwnership(context);

        if (Thread.currentThread().isInterrupted()
                || context.isDeadlineExceeded()) {

            throw new IOException(
                    "Job execution deadline exceeded");
        }

        String machineId =
                requireReplacementMachineId(context);

        InstaBoxSshConfigEntity config =
                requireSshConfiguration(machineId);

        validateEndpoint(config);

        validateRegisteredConnection(
                machineId,
                config);

        int timeoutMs = resolveTimeout(
                context,
                requestedTimeoutMs);

        SshCommandRequest request =
                SshCommandRequest.builder()

                        .command(command)

                        .timeoutMs(timeoutMs)

                        .persistent(false)

                        .build();

        return commandService.execute(
                machineId,
                request);
    }

    // =====================================================
    // COMMAND SUCCESS VALIDATION
    // =====================================================

    public boolean isSuccessful(
            SshCommandResult result) {

        return result != null

                && result.success()

                && !result.timedOut()

                && Integer.valueOf(0).equals(
                        result.exitCode());
    }

    // =====================================================
    // REPLACEMENT MACHINE ID
    // =====================================================

    public String requireReplacementMachineId(
            JobContext context) {

        String machineId =
                stateService.getReplacementMachineId(
                        context);

        if (machineId == null
                || machineId.isBlank()) {

            throw new JobEngineException(
                    "REPLACEMENT_MACHINE_REQUIRED",
                    "Replacement machine ID is unavailable");
        }

        String stateMachineId =
                context.getStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        if (!Objects.equals(
                machineId,
                stateMachineId)) {

            throw new JobEngineException(
                    "REPLACEMENT_MACHINE_MISMATCH",
                    "Replacement machine identity does not match job state");
        }

        return machineId;
    }

    // =====================================================
    // GET REPLACEMENT SSH CONFIGURATION
    // =====================================================

    private InstaBoxSshConfigEntity requireSshConfiguration(
            String machineId) {

        return sshConfigRepository
                .findByMachineId(machineId)

                .orElseThrow(() ->
                        new JobEngineException(
                                "REPLACEMENT_SSH_CONFIG_REQUIRED",
                                "Verified replacement SSH configuration "
                                        + "is not available"));
    }

    // =====================================================
    // VALIDATE SSH ENDPOINT
    // =====================================================

    private void validateEndpoint(
            InstaBoxSshConfigEntity config) {

        if (config.getHost() == null

                || !config.getHost().equalsIgnoreCase(
                        properties.getTrustedHost())) {

            throw new JobEngineException(
                    "UNTRUSTED_SSH_HOST",
                    "SSH endpoint is not trusted");
        }

        if (config.getPort() == null

                || config.getPort() < 1

                || config.getPort() > 65535) {

            throw new JobEngineException(
                    "INVALID_SSH_PORT",
                    "Invalid replacement SSH port");
        }

        if (config.getUsername() == null
                || config.getUsername().isBlank()) {

            throw new JobEngineException(
                    "INVALID_SSH_USERNAME",
                    "Replacement SSH username is unavailable");
        }
    }

    // =====================================================
    // VALIDATE EXISTING REGISTRATION
    // =====================================================

    private void validateRegisteredConnection(
            String machineId,
            InstaBoxSshConfigEntity expected) {

        var registered =
                connectionRegistry.require(machineId)
                        .config();

        boolean valid =

                Objects.equals(
                        registered.host(),
                        expected.getHost())

                && registered.port() == expected.getPort()

                && Objects.equals(
                        registered.username(),
                        expected.getUsername())

                && registered.hostKey().verificationType()
                        == HostKeyVerificationType.KNOWN_HOSTS

                && Objects.equals(
                        registered.hostKey().knownHostsPath(),
                        properties.getKnownHostsPath())

                && registered.authentication().type()
                        == SshAuthType.PUBLIC_KEY

                && Objects.equals(
                        registered.authentication().privateKeyPath(),
                        properties.getPrivateKeyPath());

        if (!valid) {

            throw new JobEngineException(
                    "SSH_REGISTRATION_CONFLICT",
                    "Existing SSH registration does not match "
                            + "the verified replacement configuration");
        }
    }

    // =====================================================
    // RESOLVE COMMAND TIMEOUT
    // =====================================================

    private int resolveTimeout(
            JobContext context,
            int requestedTimeoutMs) throws IOException {

        long timeout = Math.min(

                requestedTimeoutMs,

                sshManagerProperties
                        .getCommand()
                        .getMaxTimeoutMs());

        if (context.deadline() != null) {

            long remainingMs = Duration.between(

                    Instant.now(),

                    context.deadline()

            ).toMillis();

            // Reserve time for command queue acquisition
            // and result persistence.

            long reservedMs =

                    2L * sshManagerProperties
                            .getCommand()
                            .getQueueTimeoutMs()

                    + 5000L;

            timeout = Math.min(
                    timeout,
                    remainingMs - reservedMs);
        }

        if (timeout < 1000) {

            throw new IOException(
                    "Insufficient remaining execution time");
        }

        return (int) timeout;
    }

    // =====================================================
    // VALIDATE LOCAL KEY FILE
    // =====================================================

    private void validateReadableFile(
            String filePath,
            String description) {

        if (filePath == null
                || filePath.isBlank()) {

            throw new JobEngineException(
                    "SSH_FILE_REQUIRED",
                    description + " path is required");
        }

        Path path = Path.of(filePath);

        if (!Files.isRegularFile(path)
                || !Files.isReadable(path)) {

            throw new JobEngineException(
                    "SSH_FILE_UNAVAILABLE",
                    description + " is unavailable");
        }
    }
}