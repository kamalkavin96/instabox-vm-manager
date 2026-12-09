package com.kamalkavin96.backend.instabox.docker.service;

import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.instabox.docker.client.DockerUnixSocketClient;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.JsonNode;

@Slf4j
@Service
@RequiredArgsConstructor
public class DockerSyncService {

        private final DockerUnixSocketClient client;

        private final DockerInventoryWriter writer;

        private final InstaboxMachineRepository machines;

        private final SshSessionManager ssh;

        private final ConcurrentHashMap<String, Status> statuses = new ConcurrentHashMap<>();

        private final Set<String> running = ConcurrentHashMap.newKeySet();

        // ###################################################
        // Synchronization Status
        // ###################################################

        public record Status(
                        String state,
                        Instant lastSuccess,
                        Instant lastAttempt) {
        }

        public Status status(String id) {

                return statuses.getOrDefault(
                                id,
                                new Status("UNKNOWN", null, null));
        }

        // ###################################################
        // Synchronize Docker Inventory
        // ###################################################

        public Status sync(String id) {

                if (!running.add(id)) {

                        Status previousStatus = status(id);

                        return new Status(
                                        "SYNCING",
                                        previousStatus.lastSuccess(),
                                        Instant.now());
                }

                Instant attempt = Instant.now();

                Instant previous = status(id).lastSuccess();

                try {

                        if (machines.findByMachineId(id).isEmpty()) {

                                return new Status(
                                                "NOT_FOUND",
                                                previous,
                                                attempt);
                        }

                        var connection = ssh.getStatus(id);

                        if (!connection.connected()

                                        || !"INSTABOX".equalsIgnoreCase(
                                                        connection.provider())) {

                                statuses.put(
                                                id,
                                                new Status(
                                                                "OFFLINE",
                                                                previous,
                                                                attempt));

                        } else {

                                JsonNode containers = array(
                                                client.get(
                                                                id,
                                                                "/containers/json?all=true"));

                                JsonNode images = array(
                                                client.get(
                                                                id,
                                                                "/images/json?all=true"));

                                JsonNode networks = array(
                                                client.get(
                                                                id,
                                                                "/networks"));

                                JsonNode volumes = array(
                                                client.get(
                                                                id,
                                                                "/volumes").path("Volumes"));

                                writer.save(
                                                id,
                                                containers,
                                                images,
                                                networks,
                                                volumes);

                                statuses.put(
                                                id,
                                                new Status(
                                                                "SYNCED",
                                                                Instant.now(),
                                                                attempt));
                        }

                } catch (Exception exception) {

                        statuses.put(
                                        id,
                                        new Status(
                                                        "FAILED",
                                                        previous,
                                                        attempt));

                        log.warn(
                                        "Docker sync failed for {}: {}",
                                        id,
                                        exception);

                } finally {

                        running.remove(id);
                }

                return status(id);
        }

        // ###################################################
        // Validate Docker API Response
        // ###################################################

        private JsonNode array(JsonNode node) {

                if (node == null || !node.isArray()) {

                        throw new IllegalArgumentException(
                                        "Invalid Docker inventory");
                }

                return node;
        }
}