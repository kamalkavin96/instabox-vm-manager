package com.kamalkavin96.backend.huggingface.client;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.*;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;

/** Hub repository REST and legacy HTTP LFS. No Python process or client-side HF token. */
@Component
public class HuggingFaceRepositoryWorkspaceClient {
    private static final String BASE = "https://huggingface.co";
    private static final String LFS = "application/vnd.git-lfs+json";
    private static final int JSON_LIMIT = 16 * 1024 * 1024;
    private final ObjectMapper mapper;
    private final HuggingFaceHubManagementClient hub;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(30))
            .followRedirects(HttpClient.Redirect.NEVER).build();

    public HuggingFaceRepositoryWorkspaceClient(ObjectMapper mapper, HuggingFaceHubManagementClient hub) {
        this.mapper = mapper;
        this.hub = hub;
    }

    public record Repo(String kind, String owner, String name) {
        public String prefix() { return kind.equals("models") ? "" : kind + "/"; }
        public String path() { return prefix() + owner + "/" + name; }
    }

    private URI api(Repo r, String action, String ref) {
        return UriComponentsBuilder.fromUriString(BASE).pathSegment("api", r.kind(), r.owner(), r.name(), action, "{ref}")
                .encode().buildAndExpand(ref).toUri();
    }

    private static ResponseStatusException upstream(String message) {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, message);
    }

    private static boolean hubHost(URI uri) { return "huggingface.co".equalsIgnoreCase(uri.getHost()); }

    // Restrict redirects and signed storage URLs. Credentials never follow a storage redirect.
    static URI safe(URI uri) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getUserInfo() != null
                || uri.getFragment() != null || (uri.getPort() != -1 && uri.getPort() != 443)
                || !(host.equals("huggingface.co") || host.endsWith(".huggingface.co")
                || host.equals("hf.co") || host.endsWith(".hf.co")
                || host.endsWith(".amazonaws.com") || host.endsWith(".cloudflarestorage.com"))) {
            throw upstream("Unexpected Hugging Face storage URL");
        }
        return uri;
    }

    private HttpRequest.Builder request(URI uri, String token) {
        var b = HttpRequest.newBuilder(safe(uri)).timeout(Duration.ofHours(2));
        if (token != null && hubHost(uri)) b.header("Authorization", "Bearer " + token);
        return b;
    }

    private HttpResponse<InputStream> send(HttpRequest req) {
        try { return http.send(req, HttpResponse.BodyHandlers.ofInputStream()); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); throw upstream("Repository transfer interrupted"); }
        catch (IOException e) { throw upstream("Hugging Face transfer failed"); }
    }

    private void check(int code) {
        if (code >= 200 && code < 300) return;
        if (code == 401 || code == 403) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Hugging Face token lacks repository permission");
        if (code == 404) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Repository file or revision not found");
        if (code == 409 || code == 412) throw new ResponseStatusException(HttpStatus.CONFLICT, "Repository changed or operation conflicts; refresh and review changes");
        if (code == 413) throw new ResponseStatusException(HttpStatus.valueOf(413), "Hugging Face rejected the upload size");
        if (code == 429) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Hugging Face rate limit reached");
        if (code == 400 || code == 422) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hugging Face rejected the repository operation; check path, revision, attributes and permissions");
        throw upstream("Hugging Face returned HTTP " + code);
    }

    private JsonNode json(HttpRequest req) {
        var response = send(req);
        try (var body = response.body()) {
            check(response.statusCode());
            byte[] data = body.readNBytes(JSON_LIMIT + 1);
            if (data.length > JSON_LIMIT) throw upstream("Repository response too large");
            return data.length == 0 ? mapper.createObjectNode() : mapper.readTree(data);
        } catch (IOException e) { throw upstream("Cannot read Hugging Face response"); }
    }

    private void success(HttpRequest req) {
        var response = send(req);
        try (var ignored = response.body()) { check(response.statusCode()); }
        catch (IOException ex) { throw upstream("Hugging Face response failed"); }
    }

    public String logs(String token, Repo repo, String type) {
        if (!repo.kind().equals("spaces") || !Set.of("build", "run").contains(type))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported log type");
        URI uri = URI.create(BASE + "/api/spaces/" + repo.owner() + "/" + repo.name() + "/logs/" + type);
        var response = send(request(uri, token).timeout(Duration.ofSeconds(20)).header("Accept", "text/event-stream").GET().build());
        var buffer = new ByteArrayOutputStream();
        try (var stream = response.body()) {
            check(response.statusCode());
            // Bounded snapshot: no quiet SSE stream can tie up a request indefinitely.
            java.util.concurrent.CompletableFuture.delayedExecutor(5, java.util.concurrent.TimeUnit.SECONDS)
                    .execute(() -> { try { stream.close(); } catch (IOException ignored) {} });
            byte[] chunk = new byte[8192];
            try {
                while (buffer.size() < 1024 * 1024) {
                    int n = stream.read(chunk, 0, Math.min(chunk.length, 1024 * 1024 - buffer.size()));
                    if (n < 0) break;
                    buffer.write(chunk, 0, n);
                }
            } catch (IOException ignored) { /* timeout: return complete events received */ }
        } catch (IOException ex) { throw upstream("Cannot close log response"); }
        StringBuilder result = new StringBuilder();
        for (String line : buffer.toString(StandardCharsets.UTF_8).split("\\R")) {
            if (!line.startsWith("data: {")) continue;
            try {
                JsonNode event = mapper.readTree(line.substring(6));
                result.append(event.path("data").asText()).append('\n');
            } catch (Exception ignored) { /* last partial event */ }
        }
        return result.toString();
    }

    private HttpRequest post(URI uri, String token, String contentType, Object data) {
        return request(uri, token).header("Content-Type", contentType).header("Accept", contentType.equals(LFS) ? LFS : "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(data))).build();
    }

    private String discussionPath(Repo r) { return BASE + "/api/" + r.kind() + "/" + r.owner() + "/" + r.name() + "/discussions"; }
    public JsonNode pullRequests(String token, Repo r, int page) {
        if(page < 0 || page > 1000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page");
        return json(request(URI.create(discussionPath(r) + "?type=pull_request&p=" + page),token).GET().build());
    }
    public JsonNode pullRequest(String token, Repo r, int number) {
        if(number < 1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pull request");
        JsonNode data = json(request(URI.create(discussionPath(r) + "/" + number + "?diff=1"),token).GET().build());
        if(!data.path("isPullRequest").asBoolean(false)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not a pull request");
        return data;
    }
    public JsonNode updatePullRequest(String token, Repo r, int number, String action, String comment) {
        JsonNode current = pullRequest(token,r,number);
        String state = current.path("status").asText();
        Map<String,Object> body = new HashMap<>();
        if(comment != null && !comment.isBlank()) body.put("comment",comment);
        String endpoint;
        switch(action) {
            case "merge" -> {
                if(!state.equals("open") || (current.path("filesWithConflicts").isArray() && current.path("filesWithConflicts").size()>0))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Pull request is not open or has merge conflicts");
                endpoint="merge";
            }
            case "open", "closed" -> { endpoint="status"; body.put("status",action); }
            case "comment" -> {
                if(!body.containsKey("comment")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Comment required");
                endpoint="comment";
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported pull request operation");
        }
        success(post(URI.create(discussionPath(r)+"/"+number+"/"+endpoint),token,"application/json",body));
        return mapper.createObjectNode();
    }

    public List<JsonNode> history(String token, Repo r, String ref) {
        // Existing client validates pagination origins. UI displays recent commits.
        return hub.pages(token, api(r, "commits", ref));
    }

    public JsonNode tag(String token, Repo r, String ref, String tag, boolean delete) {
        if (delete) success(request(api(r, "tag", tag), token).DELETE().build());
        else success(post(api(r, "tag", ref), token, "application/json", Map.of("tag", tag)));
        return mapper.createObjectNode();
    }

    public HttpResponse<InputStream> open(String token, Repo r, String ref, String path) {
        var builder = UriComponentsBuilder.fromUriString(BASE);
        if (!r.kind().equals("models")) builder.pathSegment(r.kind());
        builder.pathSegment(r.owner(), r.name(), "resolve", "{ref}");
        Map<String,Object> vars = new HashMap<>();
        vars.put("ref", ref);
        int i = 0;
        for (String segment : path.split("/")) {
            String key = "p" + i++;
            builder.pathSegment("{" + key + "}");
            vars.put(key, segment);
        }
        URI uri = builder.encode().buildAndExpand(vars).toUri();
        for (int n = 0; n < 8; n++) {
            var res = send(request(uri, token).GET().build());
            if (res.statusCode() >= 300 && res.statusCode() < 400) {
                try (var ignored = res.body()) {
                    uri = safe(uri.resolve(res.headers().firstValue("Location")
                            .orElseThrow(() -> upstream("Missing redirect from Hugging Face"))));
                } catch (IOException e) { throw upstream("Cannot follow download redirect"); }
            } else {
                if (res.statusCode() >= 200 && res.statusCode() < 300) return res;
                try { res.body().close(); } catch (IOException ignored) {}
                check(res.statusCode());
            }
        }
        throw upstream("Too many repository download redirects");
    }

    public byte[] read(String token, Repo r, String ref, String path, int limit) {
        try (var stream = open(token, r, ref, path).body()) {
            var bytes = stream.readNBytes(limit + 1);
            if (bytes.length > limit) throw new ResponseStatusException(HttpStatus.valueOf(413), "File exceeds the editor preview limit; download it instead");
            return bytes;
        } catch (IOException e) { throw upstream("File read failed"); }
    }

    public String mode(String token, Repo repo, String ref, String path, long size, byte[] sample) {
        JsonNode res = json(post(api(repo, "preupload", ref), token, "application/json",
                Map.of("files", List.of(Map.of("path", path, "size", size,
                        "sample", Base64.getEncoder().encodeToString(sample))))));
        JsonNode files = res.path("files");
        if (!files.isArray() || files.size() != 1 || !path.equals(files.get(0).path("path").asText()))
            throw upstream("Invalid preupload response");
        var item = files.get(0);
        if (item.path("shouldIgnore").asBoolean(false)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is ignored by repository rules");
        String mode = size == 0 ? "regular" : item.path("uploadMode").asText();
        if (!Set.of("regular", "lfs").contains(mode))
            throw upstream("Repository returned an unsupported upload protocol");
        return mode;
    }

    public Map<String,Object> regular(String path, byte[] bytes) {
        return Map.of("key", "file", "value", Map.of("path", path, "encoding", "base64",
                "content", Base64.getEncoder().encodeToString(bytes)));
    }

    public Map<String,Object> lfs(String path, String oid, long size) {
        return Map.of("key", "lfsFile", "value", Map.of("path", path, "algo", "sha256", "oid", oid, "size", size));
    }

    public JsonNode commit(String token, Repo repo, String ref, String parent, String message, String description,
                           List<Map<String,Object>> operations, boolean pullRequest) {
        var header = Map.of("key", "header", "value", Map.of("summary", message, "description", description, "parentCommit", parent));
        StringBuilder body = new StringBuilder(mapper.writeValueAsString(header)).append('\n');
        for (var op : operations) body.append(mapper.writeValueAsString(op)).append('\n');
        URI uri = api(repo, "commit", ref);
        if (pullRequest) uri = URI.create(uri.toASCIIString() + "?create_pr=1");
        return json(request(uri, token).header("Content-Type", "application/x-ndjson").header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build());
    }

    public void uploadLfs(String token, Repo repo, String ref, Path file, String oid, long size) throws IOException {
        URI batch = URI.create(BASE + "/" + repo.path() + ".git/info/lfs/objects/batch");
        JsonNode payload = json(post(batch, token, LFS, Map.of("operation", "upload", "transfers", List.of("basic", "multipart"),
                "hash_algo", "sha256", "ref", Map.of("name", ref), "objects", List.of(Map.of("oid", oid, "size", size)))));
        var objects = payload.path("objects");
        if (!objects.isArray() || objects.size() != 1) throw upstream("Invalid LFS batch result");
        var obj = objects.get(0);
        if (!oid.equals(obj.path("oid").asText()) || size != obj.path("size").asLong(-1) || obj.has("error"))
            throw upstream("Hugging Face rejected the LFS object");
        if (!obj.hasNonNull("actions")) return; // Content already exists.
        var actions = obj.path("actions");
        var upload = actions.path("upload");
        if (!upload.isObject()) throw upstream("Missing LFS upload action");
        URI uploadUri = safe(URI.create(upload.path("href").asText()));
        JsonNode header = upload.path("header");
        if (header.has("chunk_size")) {
            long chunk;
            try { chunk = Long.parseLong(header.path("chunk_size").asText()); }
            catch (NumberFormatException ex) { throw upstream("Invalid LFS chunk length"); }
            if (chunk <= 0 || chunk > 5L * 1024 * 1024 * 1024) throw upstream("Invalid LFS chunk length");
            long count = (size + chunk - 1) / chunk;
            if (count < 1 || count > 10000) throw upstream("Invalid LFS part count");
            List<Map<String,Object>> parts = new ArrayList<>();
            for (int i = 1; i <= count; i++) {
                long offset = (i - 1L) * chunk, length = Math.min(chunk, size - offset);
                URI part = safe(URI.create(header.path(Integer.toString(i)).asText()));
                var publisher = HttpRequest.BodyPublishers.fromPublisher(HttpRequest.BodyPublishers.ofInputStream(() -> {
                    try { return slice(file, offset, length); }
                    catch (IOException ex) { throw new UncheckedIOException(ex); }
                }), length);
                var res = send(request(part, null).PUT(publisher).build());
                try (var ignored = res.body()) {
                    check(res.statusCode());
                    String etag = res.headers().firstValue("ETag").orElseThrow(() -> upstream("LFS part missing ETag"));
                    parts.add(Map.of("partNumber", i, "etag", etag));
                }
            }
            success(post(uploadUri, null, LFS, Map.of("oid", oid, "parts", parts)));
        } else {
            var res = send(request(uploadUri, null).PUT(HttpRequest.BodyPublishers.ofFile(file)).build());
            try (var ignored = res.body()) { check(res.statusCode()); }
        }
        if (actions.hasNonNull("verify")) {
            var verify = safe(URI.create(actions.path("verify").path("href").asText()));
            success(post(verify, token, "application/json", Map.of("oid", oid, "size", size)));
        }
    }

    static InputStream slice(Path file, long offset, long length) throws IOException {
        InputStream in = Files.newInputStream(file);
        try { in.skipNBytes(offset); }
        catch (IOException ex) { in.close(); throw ex; }
        return new FilterInputStream(in) {
            long remaining = length;
            @Override public int read() throws IOException {
                if (remaining == 0) return -1;
                int n = in.read(); if (n == -1) throw new EOFException(); remaining--; return n;
            }
            @Override public int read(byte[] buffer, int off, int len) throws IOException {
                if (len == 0) return 0;
                if (remaining == 0) return -1;
                int n = in.read(buffer, off, (int)Math.min(remaining, len));
                if (n < 0) throw new EOFException();
                remaining -= n; return n;
            }
        };
    }
}
