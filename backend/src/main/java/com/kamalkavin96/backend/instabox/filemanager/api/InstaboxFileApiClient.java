package com.kamalkavin96.backend.instabox.filemanager.api;

import com.kamalkavin96.backend.instabox.properties.InstaboxApiProperties;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;
import com.kamalkavin96.backend.instabox.filemanager.properties.FileManagerProperties;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

/** Keys stay on the server. No retries of non-idempotent exec calls, no redirects. */
@Component
public class InstaboxFileApiClient {
    private final InstaboxMachineRepository machines;
    private final InstaboxOrganizationRepository organizations;
    private final FileManagerProperties limits;
    private final String base;
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_2)
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    // Avoid a generated record toString exposing the credential.
    public static final class Target {
        private final String id;
        private final String key;
        private Target(String id, String key) { this.id = id; this.key = key; }
        public String id() { return id; }
    }

    public InstaboxFileApiClient(InstaboxMachineRepository machines,
            InstaboxOrganizationRepository organizations, FileManagerProperties limits,
            InstaboxApiProperties properties) {
        this.machines = machines;
        this.organizations = organizations;
        this.limits = limits;
        this.base = properties.getBaseUrl().replaceAll("/+$", "");
    }

    public Target target(String id) {
        try {
            URI url = URI.create(base);
            if (!"https".equalsIgnoreCase(url.getScheme()) || url.getHost() == null
                    || url.getUserInfo() != null || url.getQuery() != null || url.getFragment() != null) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException e) {
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "REST files require a trusted HTTPS instabox.api.base-url");
        }
        if (!limits.isEnabled()) throw error(HttpStatus.SERVICE_UNAVAILABLE, "File manager is disabled");
        // Native file reads follow symlinks and may run as root. Never weaken a restricted SFTP root.
        if (!"/".equals(limits.getRootPath())) {
            throw error(HttpStatus.FORBIDDEN, "REST file access requires rootPath=/; use SFTP for restricted roots");
        }
        if (id == null || !id.matches("m_[a-z2-7]{26}")) {
            throw error(HttpStatus.BAD_REQUEST, "Invalid sandbox ID");
        }
        var machine = machines.findByMachineId(id)
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Machine not found"));
        var org = organizations.findByOrganizationId(machine.getOrganizationId())
                .orElseThrow(() -> error(HttpStatus.CONFLICT, "Machine organization is not configured"));
        String key = org.getApiKey();
        if (key == null || key.isBlank()) throw error(HttpStatus.CONFLICT, "Organization API key is missing");
        return new Target(id, key);
    }

    private HttpRequest.Builder request(Target target, String route, String path, Duration timeout) {
        return request(target, route, path, timeout, "");
    }

    private HttpRequest.Builder request(Target target, String route, String path, Duration timeout, String querySuffix) {
        String query = path == null ? "" : "?path=" + URLEncoder.encode(path, StandardCharsets.UTF_8) + querySuffix;
        return HttpRequest.newBuilder(URI.create(base + "/machines/" + target.id + route + query))
                .timeout(timeout)
                .header("X-API-Key", target.key);
    }

    public JsonNode list(Target target, String path) {
        return jsonResponse(request(target, "/files", path, Duration.ofSeconds(90))
                .header("Accept", "application/json").GET().build());
    }

    public JsonNode command(Target target, String script, Map<String, Object> arguments) {
        String payload = json.writeValueAsString(Map.of(
                "argv", java.util.List.of("python3", "-c", script),
                "stdin", json.writeValueAsString(arguments),
                "timeoutSeconds", 60,
                "noHistory", true));
        JsonNode result = jsonResponse(request(target, "/exec", null, Duration.ofSeconds(90))
                .header("Accept", "application/json").header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload)).build());
        if (result.path("timedOut").asBoolean(false)) {
            throw error(HttpStatus.GATEWAY_TIMEOUT, "Remote operation timed out; refresh before retrying");
        }
        if (result.path("exitCode").asInt(-1) != 0 || result.path("truncated").asBoolean(false)
                || result.path("invalidUtf8").asBoolean(false)) {
            throw error(HttpStatus.BAD_GATEWAY, "Remote helper failed (python3 required); refresh before retrying");
        }
        try {
            JsonNode response = json.readTree(result.path("stdout").asText(""));
            if (response == null || !response.isObject()) throw new IllegalArgumentException();
            return response;
        } catch (RuntimeException e) {
            throw error(HttpStatus.BAD_GATEWAY, "Invalid response from remote filesystem helper");
        }
    }

    public JsonNode upload(Target target, String path, HttpRequest.BodyPublisher body) {
        return jsonResponse(request(target, "/files", path, Duration.ofHours(2), "&mode=0600")
                .header("Accept", "application/json")
                .header("Content-Type", "application/octet-stream").PUT(body).build());
    }

    public HttpResponse<InputStream> download(Target target, String path) {
        return send(request(target, "/files/content", path, Duration.ofHours(2))
                .header("Accept", "application/octet-stream").GET().build());
    }

    private JsonNode jsonResponse(HttpRequest request) {
        var response = send(request);
        try (InputStream in = response.body()) {
            byte[] raw = in.readNBytes(16 * 1024 * 1024 + 1);
            if (raw.length > 16 * 1024 * 1024) {
                throw error(HttpStatus.BAD_GATEWAY, "Upstream JSON response exceeds limit");
            }
            JsonNode value = json.readTree(raw);
            if (value == null || !value.isObject()) throw error(HttpStatus.BAD_GATEWAY, "Invalid Instabox JSON response");
            return value;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw error(HttpStatus.BAD_GATEWAY, "Unable to read Instabox JSON response");
        }
    }

    private HttpResponse<InputStream> send(HttpRequest request) {
        HttpResponse<InputStream> response;
        try {
            response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "Instabox request interrupted; refresh before retrying");
        } catch (java.net.http.HttpTimeoutException e) {
            throw error(HttpStatus.GATEWAY_TIMEOUT, "Instabox request timed out; refresh before retrying");
        } catch (IOException e) {
            throw error(HttpStatus.BAD_GATEWAY, "Instabox connection failed; refresh before retrying");
        }
        int status = response.statusCode();
        if (status >= 200 && status < 300) return response;
        String code = "";
        try (InputStream in = response.body()) {
            JsonNode value = json.readTree(in.readNBytes(64 * 1024));
            code = value.path("error").path("code").asText(value.path("code").asText(""));
        } catch (IOException | RuntimeException ignored) {
            // Do not include upstream bodies or URLs in errors/logs (credentials and paths).
        }
        String message = switch (code) {
            case "machine_not_running" -> "Machine is not running. Start or resume it first.";
            case "machine_cooldown" -> "Machine is cooling down. Try again when allowed by Instabox.";
            case "missing_scope", "insufficient_scope" -> "Organization API key requires machines:write scope.";
            case "missing_key", "invalid_key", "expired_key", "revoked_key", "api_key_expired", "api_key_revoked" -> "Organization API key is invalid or expired.";
            case "not_found", "missing_parent" -> "File, directory or machine not found.";
            case "permission_denied" -> "Remote filesystem permission denied.";
            case "quota_exceeded", "rate_limited", "concurrency_limit" -> "Instabox request limit reached. Try later.";
            case "no_space" -> "Remote disk is full.";
            case "not_a_file" -> "Operation requires a regular file.";
            default -> "Instabox filesystem request failed (HTTP " + status + ").";
        };
        HttpStatus mapped = HttpStatus.resolve(status);
        if (mapped == null || status < 400) mapped = HttpStatus.BAD_GATEWAY;
        // Upstream org authentication is not the Cloud Manager browser session.
        if (status == 401) mapped = HttpStatus.FORBIDDEN;
        throw error(mapped, message);
    }

    static ResponseStatusException error(HttpStatus status, String reason) {
        return new ResponseStatusException(status, reason);
    }
}
