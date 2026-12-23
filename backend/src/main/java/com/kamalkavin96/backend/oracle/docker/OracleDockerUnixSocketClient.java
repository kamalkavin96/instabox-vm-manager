package com.kamalkavin96.backend.oracle.docker;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class OracleDockerUnixSocketClient {
    private static final String DOCKER_SOCKET = "/var/run/docker.sock";
    private static final String STATUS_MARKER = "\n__CLOUD_MANAGER_DOCKER_HTTP__:";
    private static final Set<String> ALLOWED_METHODS = Set.of("GET", "POST", "DELETE");
    private final OracleDockerWorkspaceSshClient ssh;
    private final ObjectMapper mapper;

    public JsonNode get(OracleDockerTarget machineId, String path) {
        String response = execute(machineId, "GET", path);
        try {
            return mapper.readTree(response);
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Docker JSON response");
        }
    }

    public void post(OracleDockerTarget machineId, String path) {
        execute(machineId, "POST", path);
    }

    public void delete(OracleDockerTarget machineId, String path) {
        execute(machineId, "DELETE", path);
    }

    public String execute(OracleDockerTarget machineId, String method, String path) {
        return execute(machineId, method, path, null, 40);
    }

    /** Only internal, allowlisted Docker service code calls this method. */
    public String execute(OracleDockerTarget machineId, String method, String path, Object body, int seconds) {
        validateRequest(machineId, method, path);
        if (seconds < 1 || seconds > 240) throw new IllegalArgumentException("Invalid Docker timeout");
        String json = body == null ? null : mapper.writeValueAsString(body);
        if (json != null && json.length() > 16384) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Docker request is too large");
        }
        String command = OracleDockerCommands.CURL + " --silent --show-error --globoff"
                + " --connect-timeout 5 --max-time " + seconds
                + " --unix-socket " + shellQuote(DOCKER_SOCKET)
                + " --request " + method
                + (json == null ? "" : " --header 'Content-Type: application/json' --data-binary " + shellQuote(json))
                + " --write-out " + shellQuote(STATUS_MARKER + "%{http_code}")
                + " --url " + shellQuote("http://localhost" + path);
        var result = run(machineId, command, seconds + 5);
        if (result.truncated()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Docker response exceeded output limit; synchronize before retrying a write");
        }
        if (!Integer.valueOf(0).equals(result.exitCode())) {
            if (Integer.valueOf(28).equals(result.exitCode())) {
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                        "Docker request timed out; synchronize before retrying a write");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to reach Docker socket. Check Docker installation and SSH user permissions or passwordless sudo.");
        }
        String output = new String(result.output(), StandardCharsets.UTF_8);
        int marker = output.lastIndexOf(STATUS_MARKER);
        if (marker < 0) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Missing Docker HTTP status");
        int status;
        try {
            status = Integer.parseInt(output.substring(marker + STATUS_MARKER.length()).trim());
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Docker HTTP status");
        }
        String payload = output.substring(0, marker);
        // Docker lifecycle calls can return 304 when already in the requested state.
        if ((status >= 200 && status < 300) || status == 304) return payload;
        if (status == 400 || status == 403 || status == 404 || status == 409 || status == 429) {
            throw new ResponseStatusException(HttpStatusCode.valueOf(status), message(payload, status));
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, message(payload, status));
    }

    /** Docker CLI demultiplexes Docker's binary stdout/stderr log framing. */
    public String logs(OracleDockerTarget machineId, String id) {
        if (id == null || !id.matches("[a-f0-9]{64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Full container ID is required");
        }
        var result = run(machineId, OracleDockerCommands.DOCKER + "logs --tail 200 --timestamps -- " + shellQuote(id), 45);
        if (!Integer.valueOf(0).equals(result.exitCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Docker logs unavailable (check CLI and logging driver)");
        }
        String out = new String(result.output(), StandardCharsets.UTF_8) + (result.error().isBlank() ? "" : "\n[stderr]\n" + result.error());
        int limit = 200000;
        if (out.length() > limit || result.truncated()) {
            return out.substring(0, Math.min(limit, out.length())) + "\n[Output truncated]";
        }
        return out;
    }

    public java.util.Map<String,Object> inventory(OracleDockerTarget target) {
        // One SSH session and one bounded response, four read-only Engine operations.
        String command = "set -e; " + OracleDockerCommands.CURL
            + " --silent --show-error --fail --max-time 12 --unix-socket /var/run/docker.sock 'http://localhost/containers/json?all=true'; "
            + "printf '\\n__CM_DOCKER_SECTION__\\n'; $cm_sudo curl --silent --show-error --fail --max-time 12 --unix-socket /var/run/docker.sock 'http://localhost/images/json?all=false'; "
            + "printf '\\n__CM_DOCKER_SECTION__\\n'; $cm_sudo curl --silent --show-error --fail --max-time 12 --unix-socket /var/run/docker.sock 'http://localhost/volumes'; "
            + "printf '\\n__CM_DOCKER_SECTION__\\n'; $cm_sudo curl --silent --show-error --fail --max-time 12 --unix-socket /var/run/docker.sock 'http://localhost/networks'";
        var result=run(target,command,55);
        if(!Integer.valueOf(0).equals(result.exitCode())) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                "Docker inventory unavailable. Verify Docker is installed and the SSH user can access the Unix socket or has passwordless sudo.");
        if(result.truncated()) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Docker inventory exceeded 8 MiB.");
        String[] sections=new String(result.output(),StandardCharsets.UTF_8).split("\n__CM_DOCKER_SECTION__\n",-1);
        if(sections.length!=4) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Incomplete Docker inventory.");
        try {
            var containers=mapper.readTree(sections[0]); var images=mapper.readTree(sections[1]);
            var volumes=mapper.readTree(sections[2]).path("Volumes"); var networks=mapper.readTree(sections[3]);
            if(!containers.isArray()||!images.isArray()||!(volumes.isArray()||volumes.isNull())||!networks.isArray())
                throw new IllegalArgumentException();
            var resultMap=new java.util.LinkedHashMap<String,Object>();
            resultMap.put("containers",rows(containers,"Id","Names","Image","ImageID","Created","State","Status","Ports"));
            resultMap.put("images",rows(images,"Id","RepoTags","RepoDigests","Created","Size"));
            resultMap.put("volumes",rows(volumes,"Name","Driver","Scope","Mountpoint","CreatedAt"));
            resultMap.put("networks",rows(networks,"Id","Name","Driver","Scope","Internal","Attachable","Ingress","EnableIPv6","IPAM"));
            resultMap.put("sampledAt",java.time.Instant.now().toString());
            return resultMap;
        } catch(RuntimeException ex) { throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid Docker inventory JSON."); }
    }
    private java.util.List<java.util.Map<String,Object>> rows(JsonNode nodes,String... keys) {
        var list=new java.util.ArrayList<java.util.Map<String,Object>>();
        if(nodes.isArray()) for(JsonNode node:nodes) {
            var row=new java.util.LinkedHashMap<String,Object>();
            for(String key:keys) if(node.has(key)) row.put(key,node.path(key));
            list.add(row);
        }
        return list;
    }

    private OracleDockerWorkspaceSshClient.Result run(OracleDockerTarget target, String command, int timeout) {
        return ssh.execute(target, command, null, 8 * 1024 * 1024, timeout);
    }
    private String message(String payload, int status) {
        try {
            var node = mapper.readTree(payload);
            String msg = node.path("message").asText("");
            if (!msg.isBlank()) return msg.substring(0, Math.min(500, msg.length()));
        } catch (Exception ignored) {}
        return "Docker Engine returned HTTP " + status;
    }

    private void validateRequest(OracleDockerTarget machineId, String method, String path) {
        if (machineId == null || machineId.instanceId() == null || machineId.tenancyId() == null || !ALLOWED_METHODS.contains(method)
                || path == null || !path.startsWith("/") || path.startsWith("//")
                || path.indexOf('\r') >= 0 || path.indexOf('\n') >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Docker API request");
        }
    }

    private String shellQuote(String value) {
        return "'" + value.replace("'", "'\"'\"'") + "'";
    }
}
