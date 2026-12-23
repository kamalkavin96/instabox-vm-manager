package com.kamalkavin96.backend.oracle.docker;

import com.kamalkavin96.backend.oracle.workspace.OracleSshService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Explicit Docker operations; never exposes arbitrary daemon paths, JSON or shell commands. */
@Service
@RequiredArgsConstructor
public class OracleDockerManagementService {
    private final OracleDockerUnixSocketClient client;
    private final OracleSshService instances;
    private final java.util.concurrent.Semaphore[] locks = java.util.stream.IntStream.range(0,64).mapToObj(i -> new java.util.concurrent.Semaphore(1,true)).toArray(java.util.concurrent.Semaphore[]::new);
    private final ObjectMapper mapper;

    public record Request(String resourceId, String name, String image, String repository, String tag,
                          String containerId, String restartPolicy, Long memoryMiB, Integer cpuMillicores,
                          Integer hostPort, Integer containerPort, String network, String volume,
                          String mountPath, Boolean internal, Boolean confirmed) {}
    public record Result(String message, Object data, Object syncStatus) {}

    public Result execute(OracleDockerTarget machineId, String kind, String action, Request request) {
        requireMachine(machineId);
        if (request == null) throw bad("Request is required");
        if (Set.of("inspect", "logs", "stats", "top", "overview", "usage").contains(action)) {
            return new Result("Docker information loaded", read(machineId, kind, action, request), null);
        }
        if (!Boolean.TRUE.equals(request.confirmed())) throw bad("Confirm the operation before submitting");
        var lock = locks[Math.floorMod(machineId.hashCode(),locks.length)];
        if(!lock.tryAcquire()) throw new ResponseStatusException(HttpStatus.CONFLICT,"Another Docker operation is running on this instance. Retry shortly.");
        try { return new Result("Docker operation completed", write(machineId, kind, action, request), null); }
        finally { lock.release(); }
    }

    private Object read(OracleDockerTarget vm, String kind, String action, Request r) {
        if ("engine".equals(kind)) {
            return switch (action) {
                case "overview" -> Map.of(
                    "version", select(client.get(vm, "/version"), "Version", "ApiVersion", "MinAPIVersion", "Os", "Arch", "KernelVersion"),
                    "info", select(client.get(vm, "/info"), "Name", "ServerVersion", "Containers", "ContainersRunning",
                         "ContainersStopped", "ContainersPaused", "Images", "Driver", "OperatingSystem", "NCPU", "MemTotal", "DockerRootDir"));
                case "usage" -> usage(client.get(vm, "/system/df"));
                default -> throw bad("Unsupported engine action");
            };
        }
        String base = resourcePath(kind, r.resourceId());
        if ("inspect".equals(action)) {
            JsonNode info = client.get(vm, base + (Set.of("containers", "images").contains(kind) ? "/json" : ""));
            return switch (kind) {
                case "containers" -> {
                    var details = select(info, "Id", "Name", "Created", "Image", "RestartCount", "State", "Mounts");
                    details.put("Configuration", select(info.path("Config"), "Image", "Hostname", "WorkingDir", "User", "ExposedPorts"));
                    details.put("RuntimeLimits", select(info.path("HostConfig"), "RestartPolicy", "Memory", "NanoCpus", "NetworkMode", "AutoRemove"));
                    details.put("Networks", info.path("NetworkSettings").path("Networks"));
                    yield details;
                }
                case "images" -> select(info, "Id", "RepoTags", "RepoDigests", "Created", "Architecture", "Os", "Size", "VirtualSize");
                case "networks" -> select(info, "Id", "Name", "Created", "Driver", "Scope", "Internal", "Attachable", "Ingress", "EnableIPv6", "IPAM", "Containers");
                case "volumes" -> select(info, "Name", "Driver", "Scope", "Mountpoint", "CreatedAt");
                default -> throw bad("Unsupported resource type");
            };
        }
        if (!"containers".equals(kind)) throw bad("Unsupported read action");
        return switch (action) {
            case "logs" -> Map.of("logs", client.logs(vm, fullId(r.resourceId())));
            case "stats" -> select(client.get(vm, base + "/stats?stream=false"),
                    "read", "name", "id", "cpu_stats", "precpu_stats", "memory_stats", "networks", "blkio_stats", "pids_stats");
            case "top" -> client.get(vm, base + "/top");
            default -> throw bad("Unsupported container action");
        };
    }

    private Object write(OracleDockerTarget vm, String kind, String action, Request r) {
        if ("create".equals(action) || "pull".equals(action)) return create(vm, kind, action, r);
        String base = resourcePath(kind, r.resourceId());
        switch (kind) {
            case "containers" -> {
                if (Set.of("start", "stop", "restart", "pause", "unpause", "kill").contains(action)) {
                    client.post(vm, base + "/" + action);
                } else switch (action) {
                    case "rename" -> client.post(vm, base + "/rename?name=" + encode(name(r.name(), "Container name")));
                    case "update" -> {
                        Map<String, Object> body = new LinkedHashMap<>();
                        if (r.restartPolicy() != null && !r.restartPolicy().isBlank()) body.put("RestartPolicy", restart(r.restartPolicy()));
                        if (r.memoryMiB() != null) {
                            if (r.memoryMiB() < 0 || r.memoryMiB() > 1048576 || (r.memoryMiB() > 0 && r.memoryMiB() < 6))
                                throw bad("Memory must be 0 (unlimited) or 6–1048576 MiB");
                            body.put("Memory", r.memoryMiB() * 1048576L);
                        }
                        if (r.cpuMillicores() != null) {
                            if (r.cpuMillicores() < 0 || r.cpuMillicores() > 256000) throw bad("Invalid CPU limit");
                            body.put("NanoCpus", r.cpuMillicores() * 1000000L);
                        }
                        if (body.isEmpty()) throw bad("Provide at least one setting to update");
                        return jsonOrEmpty(client.execute(vm, "POST", base + "/update", body, 40));
                    }
                    case "delete" -> client.delete(vm, base + "?force=false&v=false");
                    default -> throw bad("Unsupported container operation");
                }
            }
            case "images" -> {
                switch (action) {
                    case "tag" -> {
                        String repo = repository(r.repository());
                        String tag = tag(r.tag());
                        JsonNode source = client.get(vm, base + "/json");
                        // Do not overwrite a tag on an unrelated image.
                        String ref = repo + ":" + tag;
                        try {
                            JsonNode current = client.get(vm, "/images/" + encode(ref) + "/json");
                            if (!source.path("Id").asText().equals(current.path("Id").asText()))
                                throw new ResponseStatusException(HttpStatus.CONFLICT, "Tag already points to another image");
                        } catch (ResponseStatusException exception) {
                            if (exception.getStatusCode().value() != 404) throw exception;
                        }
                        client.post(vm, base + "/tag?repo=" + encode(repo) + "&tag=" + encode(tag));
                    }
                    case "untag" -> {
                        String ref = repository(r.repository()) + ":" + tag(r.tag());
                        JsonNode source = client.get(vm, base + "/json");
                        boolean found = false;
                        for (JsonNode item : source.path("RepoTags")) if (ref.equals(item.asText())) found = true;
                        if (!found) throw new ResponseStatusException(HttpStatus.CONFLICT, "Tag no longer references this image");
                        JsonNode current = client.get(vm, "/images/" + encode(ref) + "/json");
                        if (!current.path("Id").asText().equals(source.path("Id").asText()))
                            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tag changed; refresh before retrying");
                        client.delete(vm, "/images/" + encode(ref) + "?force=false&noprune=true");
                    }
                    case "delete" -> client.delete(vm, base + "?force=false&noprune=true");
                    default -> throw bad("Unsupported image operation");
                }
            }
            case "networks" -> {
                JsonNode network = client.get(vm, base);
                String name = network.path("Name").asText("");
                if (Set.of("bridge", "host", "none", "ingress", "docker_gwbridge").contains(name) || network.path("Ingress").asBoolean())
                    throw bad("Built-in or swarm infrastructure networks are protected");
                switch (action) {
                    case "connect", "disconnect" -> {
                        String container = fullId(r.containerId());
                        client.execute(vm, "POST", base + "/" + action, Map.of("Container", container), 40);
                    }
                    case "delete" -> client.delete(vm, base);
                    default -> throw bad("Unsupported network operation");
                }
            }
            case "volumes" -> {
                if (!"delete".equals(action)) throw bad("Local volumes do not support in-place editing");
                client.delete(vm, base + "?force=false");
            }
            default -> throw bad("Unsupported resource type");
        }
        return Map.of();
    }

    private Object create(OracleDockerTarget vm, String kind, String action, Request r) {
        if ("images".equals(kind) && "pull".equals(action)) {
            String repo = repository(r.repository());
            String tag = tag(r.tag());
            String progress = client.execute(vm, "POST",
                    "/images/create?fromImage=" + encode(repo) + "&tag=" + encode(tag), null, 180);
            // Pull progress is a JSON stream; Docker can report errors inside HTTP 200.
            if (progress.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Docker returned no pull progress; synchronize before retrying");
            for (String line : progress.split("\\R")) {
                if (line.isBlank()) continue;
                JsonNode event;
                try { event = mapper.readTree(line); }
                catch (RuntimeException e) { throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid pull progress; synchronize before retrying"); }
                if (event == null || !event.isObject()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid pull progress");
                if (event.has("error") || event.has("errorDetail")) {
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Docker pull failed: " +
                            clip(event.path("errorDetail").path("message").asText(event.path("error").asText("Registry rejected pull"))));
                }
            }
            return Map.of("image", repo + ":" + tag);
        }
        if (!"create".equals(action)) throw bad("Unsupported create operation");
        Object body;
        String path;
        switch (kind) {
            case "networks" -> {
                path = "/networks/create";
                String name = name(r.name(), "Network name");
                JsonNode networks = client.get(vm, "/networks");
                if (!networks.isArray()) throw bad("Invalid network inventory");
                for (JsonNode network : networks) if (name.equals(network.path("Name").asText()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Network already exists");
                body = Map.of("Name", name, "Driver", "bridge", "Internal", Boolean.TRUE.equals(r.internal()));
            }
            case "volumes" -> {
                path = "/volumes/create";
                String name = name(r.name(), "Volume name");
                // Docker create-volume otherwise returns an existing volume.
                JsonNode list = client.get(vm, "/volumes").path("Volumes");
                if (!list.isArray() && !list.isNull()) throw bad("Invalid volume inventory");
                for (JsonNode volume : list) if (name.equals(volume.path("Name").asText()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Volume already exists");
                body = Map.of("Name", name, "Driver", "local");
            }
            case "containers" -> {
                String name = name(r.name(), "Container name");
                String image = imageRef(r.image());
                // No implicit image pulls; create from an image already on this VM.
                client.get(vm, "/images/" + encode(image) + "/json");
                path = "/containers/create?name=" + encode(name);
                Map<String, Object> config = new LinkedHashMap<>();
                Map<String, Object> host = new LinkedHashMap<>();
                config.put("Image", image);
                if (r.restartPolicy() != null && !r.restartPolicy().isBlank()) host.put("RestartPolicy", restart(r.restartPolicy()));
                if (r.hostPort() != null || r.containerPort() != null) {
                    validPort(r.hostPort()); validPort(r.containerPort());
                    String key = r.containerPort() + "/tcp";
                    config.put("ExposedPorts", Map.of(key, Map.of()));
                    host.put("PortBindings", Map.of(key, java.util.List.of(Map.of("HostIp", "127.0.0.1", "HostPort", r.hostPort().toString()))));
                }
                if (r.network() != null && !r.network().isBlank()) {
                    String network = name(r.network(), "Network name");
                    if (Set.of("host", "container", "ingress", "docker_gwbridge").contains(network)) throw bad("Use an ordinary Docker network");
                    client.get(vm, "/networks/" + encode(network));
                    host.put("NetworkMode", network);
                }
                if ((r.volume() != null && !r.volume().isBlank()) || (r.mountPath() != null && !r.mountPath().isBlank())) {
                    String volume = name(r.volume(), "Volume name");
                    String target = mountPath(r.mountPath());
                    client.get(vm, "/volumes/" + encode(volume));
                    host.put("Mounts", java.util.List.of(Map.of("Type", "volume", "Source", volume, "Target", target)));
                }
                config.put("HostConfig", host);
                body = config;
            }
            default -> throw bad("Unsupported create resource");
        }
        return jsonOrEmpty(client.execute(vm, "POST", path, body, 40));
    }

    private Object usage(JsonNode data) {
        var result = select(data, "LayersSize", "BuilderSize");
        for (String key : java.util.List.of("Images", "Containers", "Volumes", "BuildCache")) {
            JsonNode values = data.path(key);
            long size = 0;
            if (values.isArray()) for (JsonNode item : values) {
                long value = "Volumes".equals(key) ? item.path("UsageData").path("Size").asLong(-1) : item.path("Size").asLong(-1);
                if (value >= 0 && Long.MAX_VALUE - size >= value) size += value;
            }
            result.put(key, Map.of("count", values.isArray() ? values.size() : 0, "reportedBytes", size));
        }
        return result;
    }

    private Map<String, Object> select(JsonNode node, String... keys) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (String key : keys) if (node.has(key)) result.put(key, node.path(key));
        return result;
    }

    private Object jsonOrEmpty(String body) {
        if (body == null || body.isBlank()) return Map.of();
        try { return mapper.readTree(body); }
        catch (RuntimeException e) { return Map.of("warning", "Unexpected response; check synchronized inventory"); }
    }

    private String resourcePath(String kind, String id) {
        return switch (kind) {
            case "containers", "networks" -> "/" + kind + "/" + fullId(id);
            case "images" -> "/images/" + encode(imageId(id));
            case "volumes" -> "/volumes/" + encode(name(id, "Volume name"));
            default -> throw bad("Invalid Docker resource type");
        };
    }

    private String fullId(String value) {
        if (value == null || !value.matches("[a-f0-9]{64}")) throw bad("Full Docker resource ID is required");
        return value;
    }

    private String imageId(String value) {
        if (value == null || !value.matches("sha256:[a-f0-9]{64}")) throw bad("Full Docker image ID is required");
        return value;
    }

    private String name(String value, String label) {
        if (value == null || !value.matches("[a-zA-Z0-9][a-zA-Z0-9_.-]{0,254}")) throw bad("Invalid " + label);
        return value;
    }

    private String repository(String value) {
        if (value == null || value.length() > 255 || !value.matches("[a-z0-9]+(?:[._-][a-z0-9]+)*(?::[0-9]+)?(?:/[a-z0-9]+(?:[._-]+[a-z0-9]+)*)*"))
            throw bad("Invalid image repository (use lowercase repository without a tag)");
        return value;
    }

    private String tag(String value) {
        if (value == null || value.isBlank()) return "latest";
        if (!value.matches("[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}")) throw bad("Invalid image tag");
        return value;
    }

    private String imageRef(String value) {
        if (value == null || value.isBlank()) throw bad("Image is required");
        if (value.startsWith("sha256:")) return imageId(value);
        if (value.contains("@sha256:")) {
            String[] parts = value.split("@", -1);
            if (parts.length != 2) throw bad("Invalid image reference");
            repository(parts[0]); imageId(parts[1]);
            return value;
        }
        int colon = value.lastIndexOf(':');
        if (colon > value.lastIndexOf('/')) {
            repository(value.substring(0, colon)); tag(value.substring(colon + 1));
        } else repository(value);
        return value;
    }

    private Map<String, Object> restart(String policy) {
        if (!Set.of("no", "always", "unless-stopped", "on-failure").contains(policy)) throw bad("Invalid restart policy");
        return Map.of("Name", policy, "MaximumRetryCount", 0);
    }

    private void validPort(Integer port) {
        if (port == null || port < 1 || port > 65535) throw bad("Both ports must be between 1 and 65535");
    }

    private String mountPath(String value) {
        if (value == null || value.length() > 512 || !value.startsWith("/") || "/".equals(value)
                || value.contains("..") || value.indexOf('\0') >= 0 || value.contains("\n") || value.contains("\r"))
            throw bad("Provide a valid absolute non-root mount path");
        return value;
    }

    private String encode(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20"); }
    private String clip(String message) { return message.substring(0, Math.min(500, message.length())); }
    private ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
    private void requireMachine(OracleDockerTarget id) {
        instances.instance(id.tenancyId(), id.instanceId());
    }
}
