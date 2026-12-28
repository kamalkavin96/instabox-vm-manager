package com.kamalkavin96.backend.instabox.docker.service;

import com.kamalkavin96.backend.instabox.docker.client.DockerUnixSocketClient;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.Set;
import java.util.function.Supplier;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class DockerSyncService {
    private final DockerUnixSocketClient client;
    private final DockerInventoryWriter writer;
    private final InstaboxMachineRepository machines;
    private final SshSessionManager ssh;
    private final ObjectMapper mapper;
    private final ConcurrentHashMap<String, Status> statuses = new ConcurrentHashMap<>();
    private final Set<String> running = ConcurrentHashMap.newKeySet();

    // ###################################################
    // Synchronization Status
    // ###################################################
    public record Status(

            String state,
            Instant lastSuccess,
            Instant lastAttempt
        ) {}

    public Status status(String id) {
        return statuses.getOrDefault(id, new Status("UNKNOWN", null, null));
    }

    // ###################################################
    // Synchronize Docker Inventory
    // ###################################################
    public Status sync(String id) {
        if (!running.add(id)) {
            Status previousStatus = status(id);
            return new Status("SYNCING", previousStatus.lastSuccess(), Instant.now());
        }
        try {
            return syncLocked(id);
        } finally {
            running.remove(id);
        }
    }

    public record MutationResult<T>(T result, Status syncStatus) {}

    /** Prevent scheduled inventory reads from racing a management write. */
    public <T> MutationResult<T> mutate(String id, Supplier<T> operation) {
        if (!running.add(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Docker sync or another operation is running for this VM; retry shortly");
        }
        try (var lease = ssh.acquireInstabox(id)) {
            T result = operation.get();
            return new MutationResult<>(result, syncLocked(id));
        } catch (VmUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Instabox SSH unavailable");
        } catch (VmBusyException e) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Instabox SSH busy");
        } finally {
            running.remove(id);
        }
    }

    private Status syncLocked(String id) {
        Instant attempt = Instant.now();
        Instant previous = status(id).lastSuccess();
        try {
            if (machines.findByMachineId(id).isEmpty()) {
                var missing = new Status("NOT_FOUND", previous, attempt);
                statuses.put(id, missing);
                return missing;
            }
            try (var lease = ssh.acquireInstabox(id)) {
                JsonNode containers = array(client.get(id, "/containers/json?all=true"));
                JsonNode images = array(client.get(id, "/images/json?all=true"));
                JsonNode networks = array(client.get(id, "/networks"));
                JsonNode volumeList = client.get(id, "/volumes").path("Volumes");
                JsonNode volumes = volumeList.isNull() ? mapper.createArrayNode() : array(volumeList);
                writer.save(id, containers, images, networks, volumes);
                statuses.put(id, new Status("SYNCED", Instant.now(), attempt));
            }
        } catch (VmUnavailableException exception) {
            statuses.put(id, new Status("OFFLINE", previous, attempt));
        } catch (VmBusyException exception) {
            statuses.put(id, new Status("BUSY", previous, attempt));
        } catch (Exception exception) {
            statuses.put(id, new Status("FAILED", previous, attempt));
            log.warn("Docker sync failed for {}: {}", id, exception.getClass().getSimpleName());
        }
        return status(id);
    }

    // ###################################################
    // Validate Docker API Response
    // ###################################################
    private JsonNode array(JsonNode node) {
        if (node == null || !node.isArray()) {
            throw new IllegalArgumentException("Invalid Docker inventory");
        }
        return node;
    }
}
