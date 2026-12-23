package com.kamalkavin96.backend.instabox.docker.workspace;

import com.kamalkavin96.backend.instabox.docker.client.DockerUnixSocketClient;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DockerWorkspaceService {
    private final DockerUnixSocketClient client;
    private final DockerWorkspaceSshClient ssh;
    private final InstaboxMachineRepository machines;
    private final ObjectMapper mapper;

    public record Sample(String id, String name, Double cpuPercent, Double memoryPercent,
                         String memory, String networkIo, String blockIo, String pids) {}
    public record Metrics(String sampledAt, List<Sample> samples) {}

    public Metrics stats(String machine) {
        requireMachine(machine);
        // One request for every running container on this VM; avoid per-container polling.
        var result = ssh.execute(machine, "sudo -n docker --host unix:///var/run/docker.sock stats --no-stream --no-trunc --format '{{json .}}'",
                null, 2 * 1024 * 1024, 25);
        check(result, "Docker statistics unavailable.");
        List<Sample> samples = new ArrayList<>();
        for (String line : new String(result.output(), StandardCharsets.UTF_8).split("\\R")) {
            if (line.isBlank()) continue;
            JsonNode row;
            try { row = mapper.readTree(line); }
            catch (RuntimeException e) { throw error(HttpStatus.BAD_GATEWAY, "Invalid Docker statistics response."); }
            String id = row.path("ID").asText("");
            if (!id.matches("[a-f0-9]{64}")) throw error(HttpStatus.BAD_GATEWAY, "Docker returned an incomplete container ID.");
            samples.add(new Sample(id, row.path("Name").asText(id), percent(row.path("CPUPerc").asText()),
                    percent(row.path("MemPerc").asText()), row.path("MemUsage").asText("—"),
                    row.path("NetIO").asText("—"), row.path("BlockIO").asText("—"), row.path("PIDs").asText("—")));
        }
        return new Metrics(Instant.now().toString(), samples);
    }

    private Double percent(String value) {
        try {
            double parsed = Double.parseDouble(value.replace("%", "").strip());
            return Double.isFinite(parsed) && parsed >= 0 ? parsed : null;
        } catch (NumberFormatException e) { return null; }
    }

    public Map<String,Object> details(String machine, String kind, String id) {
        requireMachine(machine);
        String endpoint = switch (kind) {
            case "containers" -> "/containers/" + fullId(id) + "/json";
            case "images" -> "/images/" + encode(imageId(id)) + "/json";
            case "volumes" -> "/volumes/" + encode(volumeName(id));
            case "networks" -> "/networks/" + fullId(id);
            default -> throw error(HttpStatus.BAD_REQUEST, "Unsupported resource type.");
        };
        JsonNode info = client.get(machine, endpoint);
        Map<String,Object> response = new LinkedHashMap<>();
        if ("containers".equals(kind)) {
            response.put("overview", select(info, "Id", "Name", "Created", "Image", "RestartCount", "State"));
            response.put("configuration", select(info.path("Config"), "Image", "Hostname", "WorkingDir", "User", "ExposedPorts"));
            response.put("runtime", select(info.path("HostConfig"), "Memory", "NanoCpus", "RestartPolicy", "NetworkMode", "ReadonlyRootfs"));
            response.put("mounts", array(info.path("Mounts")));
            response.put("interfaces", info.path("NetworkSettings").path("Networks"));
            response.put("ports", info.path("NetworkSettings").path("Ports"));
            return response;
        }
        JsonNode containers = client.get(machine, "/containers/json?all=true");
        if (!containers.isArray()) throw error(HttpStatus.BAD_GATEWAY, "Invalid Docker container inventory.");
        List<Map<String,Object>> related = new ArrayList<>();
        switch (kind) {
            case "images" -> {
                response.put("overview", select(info, "Id", "RepoTags", "RepoDigests", "Created", "Architecture", "Os", "Size"));
                response.put("configuration", select(info.path("Config"), "User", "WorkingDir", "ExposedPorts", "Volumes"));
                response.put("layers", info.path("RootFS").path("Layers"));
                // Layer metadata only, not full build commands that may contain credentials.
                JsonNode history = client.get(machine, "/images/" + encode(imageId(id)) + "/history");
                List<Map<String,Object>> rows = new ArrayList<>();
                if (history.isArray()) for (JsonNode layer : history) rows.add(select(layer, "Id", "Created", "Size", "Tags"));
                response.put("history", rows);
                for (JsonNode row : containers) if (id.equals(row.path("ImageID").asText())) related.add(container(row, null, null));
            }
            case "networks" -> {
                response.put("overview", select(info, "Id", "Name", "Created", "Driver", "Scope", "Internal", "Attachable", "Ingress", "EnableIPv6", "IPAM"));
                JsonNode endpoints = info.path("Containers");
                for (JsonNode row : containers) {
                    JsonNode attachment = row.path("NetworkSettings").path("Networks").path(info.path("Name").asText());
                    String cid = row.path("Id").asText();
                    if (id.equals(attachment.path("NetworkID").asText()) || endpoints.has(cid)) {
                        var item = container(row, null, null);
                        item.put("endpoint", endpoints.has(cid) ? endpoints.path(cid) : attachment);
                        related.add(item);
                    }
                }
            }
            case "volumes" -> {
                response.put("overview", select(info, "Name", "Driver", "Scope", "Mountpoint", "CreatedAt"));
                response.put("filesSupported", ordinaryVolume(info, id));
                for (JsonNode row : containers) for (JsonNode mount : row.path("Mounts")) {
                    if ("volume".equals(mount.path("Type").asText()) && id.equals(mount.path("Name").asText()))
                        related.add(container(row, mount.path("Destination").asText(), mount.path("RW").asBoolean()));
                }
            }
        }
        response.put("containers", related);
        return response;
    }

    private Map<String,Object> container(JsonNode row, String mount, Boolean rw) {
        var data = select(row, "Id", "Names", "Image", "ImageID", "State", "Status", "Ports");
        if (mount != null) { data.put("mountPath", mount); data.put("readWrite", rw); }
        return data;
    }
    private Object array(JsonNode node) { return node.isArray() ? node : List.of(); }
    private Map<String,Object> select(JsonNode node, String... keys) {
        Map<String,Object> data = new LinkedHashMap<>();
        for (String key : keys) if (node.has(key)) data.put(key, node.path(key));
        return data;
    }

    public String volumeRoot(String machine, String name) {
        requireMachine(machine);
        volumeName(name);
        JsonNode info = client.get(machine, "/volumes/" + encode(name));
        if (!ordinaryVolume(info, name))
            throw error(HttpStatus.CONFLICT, "Only ordinary local Docker volumes without driver options are supported by the volume file browser.");
        return info.path("Mountpoint").asText();
    }
    private boolean ordinaryVolume(JsonNode info, String name) {
        String root = info.path("Mountpoint").asText("");
        JsonNode options = info.path("Options");
        return name.equals(info.path("Name").asText()) && "local".equals(info.path("Driver").asText())
                && "local".equals(info.path("Scope").asText("local"))
                && (options.isMissingNode() || options.isNull() || options.isObject() && options.size() == 0)
                && root.startsWith("/") && root.endsWith("/" + name + "/_data")
                && root.length() <= 4096 && !root.contains("/../") && root.indexOf('\0') < 0;
    }

    public void requireMachine(String id) {
        if (id == null || !id.matches("m_[a-z2-7]{26}") || machines.findByMachineId(id).isEmpty())
            throw error(HttpStatus.NOT_FOUND, "Instabox machine not found.");
    }
    public static String fullId(String value) {
        if (value == null || !value.matches("[a-f0-9]{64}")) throw error(HttpStatus.BAD_REQUEST, "Full Docker resource ID required.");
        return value;
    }
    private static String imageId(String value) {
        if (value == null || !value.matches("sha256:[a-f0-9]{64}")) throw error(HttpStatus.BAD_REQUEST, "Full image ID required.");
        return value;
    }
    private static String volumeName(String value) {
        if (value == null || !value.matches("[a-zA-Z0-9][a-zA-Z0-9_.-]{0,254}")) throw error(HttpStatus.BAD_REQUEST, "Invalid volume name.");
        return value;
    }
    private static String encode(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20"); }
    static void check(DockerWorkspaceSshClient.Result result, String fallback) {
        if (!Integer.valueOf(0).equals(result.exitCode())) {
            String detail = result.error().replaceAll("[\\p{Cntrl}&&[^\\n\\t]]", "").strip();
            if (detail.length() > 400) detail = detail.substring(0, 400);
            throw error(HttpStatus.BAD_GATEWAY, fallback + (detail.isEmpty() ? "" : " " + detail));
        }
        if (result.truncated()) throw error(HttpStatus.PAYLOAD_TOO_LARGE, "Docker response exceeded the configured size limit.");
    }
    static ResponseStatusException error(HttpStatus status, String text) { return new ResponseStatusException(status, text); }
}
