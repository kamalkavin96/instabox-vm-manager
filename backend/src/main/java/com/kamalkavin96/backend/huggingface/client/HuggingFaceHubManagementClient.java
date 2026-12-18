package com.kamalkavin96.backend.huggingface.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.util.*;
import java.util.regex.Pattern;

@Component
public class HuggingFaceHubManagementClient {
    private static final String BASE = "https://huggingface.co";
    private static final Pattern NEXT = Pattern.compile("<([^>]+)>\\s*;[^,]*?\\brel\\s*=\\s*\"?next\"?", Pattern.CASE_INSENSITIVE);
    private final RestClient client;
    private final ObjectMapper mapper;

    public HuggingFaceHubManagementClient(@Qualifier("huggingFaceRestClient") RestClient client, ObjectMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    public JsonNode get(String token, String path) {
        return client.get().uri(path).headers(h -> h.setBearerAuth(token)).retrieve().body(JsonNode.class);
    }

    public void write(String token, HttpMethod method, String path, Object body) {
        var request = client.method(method).uri(path).headers(h -> h.setBearerAuth(token));
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).body(body);
        requireSuccess(request.retrieve().toBodilessEntity());
    }

    private void requireSuccess(ResponseEntity<?> response) {
        if (!response.getStatusCode().is2xxSuccessful())
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unexpected Hugging Face response status: " + response.getStatusCode().value());
    }

    public List<JsonNode> list(String token, String kind, String owner) {
        URI uri = UriComponentsBuilder.fromUriString(BASE).path("/api/" + kind)
                .queryParam("author", owner).queryParam("full", true).build().encode().toUri();
        return pages(token, uri);
    }

    public List<JsonNode> files(String token, String kind, String owner, String name, String revision) {
        URI uri = UriComponentsBuilder.fromUriString(BASE)
                .pathSegment("api", kind, owner, name, "tree", "{revision}")
                .queryParam("recursive", true).encode().buildAndExpand(revision).toUri();
        return pages(token, uri);
    }

    public List<JsonNode> pages(String token, URI initial) {
        URI uri = initial;
        Set<URI> visited = new HashSet<>();
        List<JsonNode> result = new ArrayList<>();
        while (uri != null) {
            if (!"https".equalsIgnoreCase(uri.getScheme()) || !"huggingface.co".equalsIgnoreCase(uri.getHost())
                    || uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443)
                    || !visited.add(uri) || visited.size() > 200) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid or excessive Hugging Face pagination");
            }
            var response = client.get().uri(uri).headers(h -> h.setBearerAuth(token)).retrieve().toEntity(JsonNode.class);
            requireSuccess(response);
            var body = response.getBody();
            if (body == null || !body.isArray()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face list response");
            body.forEach(result::add);
            URI next = null;
            List<String> links = response.getHeaders().get("Link");
            for (String link : links == null ? List.<String>of() : links) {
                var match = NEXT.matcher(link);
                if (match.find()) { next = uri.resolve(match.group(1)); break; }
            }
            uri = next;
        }
        return result;
    }

    public void deleteBucketFile(String token, String owner, String name, String path) {
        String ndjson = mapper.writeValueAsString(Map.of("type", "deleteFile", "path", path)) + "\n";
        client.post().uri("/api/buckets/{owner}/{name}/batch", owner, name)
                .headers(h -> h.setBearerAuth(token))
                .contentType(MediaType.parseMediaType("application/x-ndjson"))
                .body(ndjson).retrieve().toBodilessEntity();
    }

    public void createBranch(String token, String kind, String owner, String name, String branch, String startingPoint) {
        client.post().uri(b -> b.pathSegment("api", kind, owner, name, "branch", "{ref}").build(branch))
                .headers(h -> h.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("startingPoint", startingPoint, "overwrite", false))
                .retrieve().toBodilessEntity();
    }

    public void deleteBranch(String token, String kind, String owner, String name, String branch) {
        client.delete().uri(b -> b.pathSegment("api", kind, owner, name, "branch", "{ref}").build(branch))
                .headers(h -> h.setBearerAuth(token)).retrieve().toBodilessEntity();
    }

    public void putTextFile(String token, String kind, String owner, String name, String revision, String path, String content) {
        byte[] bytes = content.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        String sample = Base64.getEncoder().encodeToString(Arrays.copyOf(bytes, Math.min(bytes.length, 512)));
        var response = client.post().uri(b -> b.pathSegment("api", kind, owner, name, "preupload", "{ref}").build(revision))
                .headers(h -> h.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("files", List.of(Map.of("path", path, "size", bytes.length, "sample", sample))))
                .retrieve().body(JsonNode.class);
        if (response == null || !response.path("files").isArray() || response.path("files").size() != 1)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face preupload response");
        var file = response.path("files").get(0);
        if (!path.equals(file.path("path").asText()) || file.path("shouldIgnore").asBoolean(false)
                || !"regular".equals(file.path("uploadMode").asText()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File requires Xet/LFS or is ignored; use the Hugging Face Hub uploader");
        String ndjson = mapper.writeValueAsString(Map.of("key", "header", "value", Map.of("summary", "Update " + path, "description", "")))
                + "\n" + mapper.writeValueAsString(Map.of("key", "file", "value", Map.of("path", path,
                "content", Base64.getEncoder().encodeToString(bytes), "encoding", "base64"))) + "\n";
        client.post().uri(b -> b.pathSegment("api", kind, owner, name, "commit", "{ref}").build(revision))
                .headers(h -> h.setBearerAuth(token)).contentType(MediaType.parseMediaType("application/x-ndjson"))
                .body(ndjson).retrieve().toBodilessEntity();
    }

    public void deleteRepositoryFile(String token, String kind, String owner, String name, String revision, String path) {
        String ndjson = mapper.writeValueAsString(Map.of("key", "header", "value", Map.of("summary", "Delete " + path, "description", "")))
                + "\n" + mapper.writeValueAsString(Map.of("key", "deletedFile", "value", Map.of("path", path))) + "\n";
        client.post().uri(b -> b.pathSegment("api", kind, owner, name, "commit", "{ref}").build(revision))
                .headers(h -> h.setBearerAuth(token)).contentType(MediaType.parseMediaType("application/x-ndjson"))
                .body(ndjson).retrieve().toBodilessEntity();
    }
}
