package com.kamalkavin96.backend.job;

import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.enums.docker.DockerApiEndpoint;

import com.kamalkavin96.backend.service.docker.InstaBoxDockerPersistenceService;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerResourcePersistenceService;
import com.kamalkavin96.backend.service.instabox.InstaboxMachineService;

import com.kamalkavin96.backend.ssh.dto.SshCommandRequest;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
@Slf4j
@RequiredArgsConstructor
public class InstaBoxDockerSyncJob {

    // =========================================================
    // CONFIGURATION
    // =========================================================

    @Value("${instabox.docker.sync.enabled:true}")
    private boolean syncEnabled;

    @Value("${instabox.docker.sync.containers.enabled:true}")
    private boolean containerSyncEnabled;

    @Value("${instabox.docker.sync.images.enabled:true}")
    private boolean imageSyncEnabled;

    @Value("${instabox.docker.sync.networks.enabled:true}")
    private boolean networkSyncEnabled;

    @Value("${instabox.docker.sync.volumes.enabled:true}")
    private boolean volumeSyncEnabled;

    @Value("${instabox.docker.sync.command-timeout-ms:15000}")
    private int commandTimeoutMs;

    // =========================================================
    // DEPENDENCIES
    // =========================================================

    private final InstaboxMachineService instaboxMachineService;

    private final SshSessionManager manager;

    private final InstaBoxDockerPersistenceService persistenceService;

    private final InstaBoxDockerResourcePersistenceService
            resourcePersistenceService;

    private final ObjectMapper objectMapper;

    // =========================================================
    // EXECUTION LOCKS
    // =========================================================

    private final AtomicBoolean containerRunning =
            new AtomicBoolean(false);

    private final AtomicBoolean imageRunning =
            new AtomicBoolean(false);

    private final AtomicBoolean networkRunning =
            new AtomicBoolean(false);

    private final AtomicBoolean volumeRunning =
            new AtomicBoolean(false);

    private static final Pattern ANSI_PATTERN =
            Pattern.compile("\\x1B\\[[0-?]*[ -/]*[@-~]");

    private static final TypeReference<Map<String, JsonNode>> RESULT_TYPE =
            new TypeReference<>() {};

    // =========================================================
    // CONTAINER SCHEDULER
    // =========================================================

    @Scheduled(
                scheduler = "dockerTaskScheduler",
                fixedDelayString =
                    "${instabox.docker.sync.containers.fixed-delay-ms:1000}",
                initialDelayString =
                    "${instabox.docker.sync.containers.initial-delay-ms:5000}"
    )
    public void syncMachineDockerContainerData() {

        executeSync(
                DockerApiEndpoint.CONTAINERS,
                containerSyncEnabled,
                containerRunning,
                persistenceService::syncMachine
        );
    }

    // =========================================================
    // IMAGE SCHEDULER
    // =========================================================

    @Scheduled(
                scheduler = "dockerTaskScheduler",
                fixedDelayString =
                    "${instabox.docker.sync.images.fixed-delay-ms:30000}",
                initialDelayString =
                    "${instabox.docker.sync.images.initial-delay-ms:8000}"
    )
    public void syncMachineDockerImageData() {

        executeSync(
                DockerApiEndpoint.IMAGES,
                imageSyncEnabled,
                imageRunning,
                resourcePersistenceService::syncImages
        );
    }

    // =========================================================
    // NETWORK SCHEDULER
    // =========================================================

    @Scheduled(
                scheduler = "dockerTaskScheduler",
                fixedDelayString =
                    "${instabox.docker.sync.networks.fixed-delay-ms:15000}",
                initialDelayString =
                    "${instabox.docker.sync.networks.initial-delay-ms:11000}"
    )
    public void syncMachineDockerNetworkData() {

        executeSync(
                DockerApiEndpoint.NETWORKS,
                networkSyncEnabled,
                networkRunning,
                resourcePersistenceService::syncNetworks
        );
    }

    // =========================================================
    // VOLUME SCHEDULER
    // =========================================================

    @Scheduled(
                scheduler = "dockerTaskScheduler",
                fixedDelayString =
                    "${instabox.docker.sync.volumes.fixed-delay-ms:30000}",
                initialDelayString =
                    "${instabox.docker.sync.volumes.initial-delay-ms:14000}"
    )
    public void syncMachineDockerVolumeData() {

        executeSync(
                DockerApiEndpoint.VOLUMES,
                volumeSyncEnabled,
                volumeRunning,
                resourcePersistenceService::syncVolumes
        );
    }

    // =========================================================
    // COMMON SYNCHRONIZATION METHOD
    // =========================================================

    private void executeSync(
            DockerApiEndpoint endpoint,
            boolean resourceEnabled,
            AtomicBoolean running,
            DockerPersistenceHandler handler) {

        if (!syncEnabled || !resourceEnabled) {
            return;
        }

        if (!running.compareAndSet(false, true)) {

            log.debug(
                    "Docker {} synchronization is already running",
                    endpoint
            );

            return;
        }

        long startTime = System.currentTimeMillis();

        int successfulMachines = 0;
        int failedMachines = 0;
        int skippedMachines = 0;

        try {

            Map<String, String> machineNames = loadMachineNames();

            SshCommandRequest request = new SshCommandRequest();

            request.setCommand(endpoint.getCommand());
            request.setPersistent(true);
            request.setTimeoutMs(commandTimeoutMs);
            request.setWorkingDirectory("/");

            Object data = manager.executeOnAll(request, null);

            if (data == null) {
                return;
            }

            JsonNode jsonObject = objectMapper.valueToTree(data);

            Map<String, JsonNode> resultMap =
                    objectMapper.convertValue(jsonObject, RESULT_TYPE);

            for (Map.Entry<String, JsonNode> entry : resultMap.entrySet()) {

                String machineId = entry.getKey();
                JsonNode value = entry.getValue();

                try {

                    if (!value.path("success").asBoolean(false)) {

                        skippedMachines++;

                        log.debug(
                                "Skipping unavailable VM: {}, Resource: {}",
                                machineId,
                                endpoint
                        );

                        continue;
                    }

                    if (value.path("timedOut").asBoolean(false)
                            || value.path("outputTruncated").asBoolean(false)) {

                        skippedMachines++;

                        log.warn(
                                "Incomplete Docker response. VM: {}, Resource: {}",
                                machineId,
                                endpoint
                        );

                        continue;
                    }

                    JsonNode stdout = parseStdout(
                            value.path("stdout")
                    );

                    JsonNode resources = extractResources(
                            endpoint,
                            stdout
                    );

                    if (resources == null || !resources.isArray()) {

                        failedMachines++;

                        log.warn(
                                "Invalid Docker response. VM: {}, Resource: {}",
                                machineId,
                                endpoint
                        );

                        continue;
                    }

                    String machineName = machineNames.getOrDefault(
                            machineId,
                            machineId
                    );

                    handler.persist(
                            machineId,
                            machineName,
                            resources
                    );

                    successfulMachines++;

                    log.debug(
                            "VM: {}, Resource: {}, Records: {}",
                            machineName,
                            endpoint,
                            resources.size()
                    );

                } catch (Exception ex) {

                    failedMachines++;

                    log.error(
                            "Docker synchronization failed. VM: {}, Resource: {}",
                            machineId,
                            endpoint,
                            ex
                    );
                }
            }

        } catch (Exception ex) {

            log.error(
                    "Docker synchronization job failed. Resource: {}",
                    endpoint,
                    ex
            );

        } finally {

            running.set(false);

            log.debug(
                    """
                    Docker synchronization completed:
                    Resource            : {}
                    Successful Machines : {}
                    Failed Machines     : {}
                    Skipped Machines    : {}
                    Duration            : {} ms
                    """,
                    endpoint,
                    successfulMachines,
                    failedMachines,
                    skippedMachines,
                    System.currentTimeMillis() - startTime
            );
        }
    }

    // =========================================================
    // MACHINE NAME LOOKUP
    // =========================================================

    private Map<String, String> loadMachineNames() {

        return instaboxMachineService.getAll()
                .stream()
                .filter(machine -> machine.getMachineId() != null)
                .collect(Collectors.toMap(
                        InstaboxMachine::getMachineId,
                        machine -> machine.getName() == null
                                ? machine.getMachineId()
                                : machine.getName(),
                        (first, second) -> first
                ));
    }

    // =========================================================
    // STDOUT JSON PARSING
    // =========================================================

    private JsonNode parseStdout(JsonNode stdout) {

        if (stdout == null || stdout.isMissingNode() || stdout.isNull()) {
            return null;
        }

        if (stdout.isTextual()) {

            String cleanedOutput = ANSI_PATTERN
                    .matcher(stdout.asText())
                    .replaceAll("")
                    .trim();

            if (cleanedOutput.isBlank()) {
                return null;
            }

            return objectMapper.readTree(cleanedOutput);
        }

        return stdout;
    }

    // =========================================================
    // RESOURCE EXTRACTION
    // =========================================================

    private JsonNode extractResources(
            DockerApiEndpoint endpoint,
            JsonNode stdout) {

        if (stdout == null) {
            return null;
        }

        return switch (endpoint) {

            case CONTAINERS, IMAGES, NETWORKS -> stdout;

            case VOLUMES -> {

                if (!stdout.isObject()) {
                    yield null;
                }

                JsonNode warnings = stdout.path("Warnings");

                if (warnings.isArray() && !warnings.isEmpty()) {

                    log.warn(
                            "Skipping volume snapshot due to Docker warnings: {}",
                            warnings
                    );

                    yield null;
                }

                JsonNode volumes = stdout.get("Volumes");

                // Docker may return null when no volumes exist.

                if (volumes != null && volumes.isNull()) {
                    yield objectMapper.createArrayNode();
                }

                yield volumes;
            }
        };
    }

    // =========================================================
    // PERSISTENCE CALLBACK
    // =========================================================

    @FunctionalInterface
    private interface DockerPersistenceHandler {

        void persist(
                String machineId,
                String machineName,
                JsonNode resources
        );
    }
}