package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceHubManagementClient;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class HuggingFaceHubManagementService {
    private final HuggingFaceHubManagementClient hub;
    private final HuggingFaceAccountRepository accounts;
    private final HuggingFaceSpaceRepository spaces;
    private final HuggingFaceSpaceService spaceService;
    private final HuggingFaceBucketService bucketService;
    private final HuggingFaceManagerInfoService managerInfoService;

    public record CreateRequest(String name, Boolean privateRepository, String sdk) {}
    public record RenameRequest(String newName) {}
    public record VisibilityRequest(Boolean privateRepository) {}
    public record SleepRequest(Integer seconds) {}
    public record FileRequest(String path, String revision) {}
    public record TextFileRequest(String path, String revision, String content) {}
    public record BranchRequest(String branch, String startingPoint) {}
    public record Receipt(boolean accepted, boolean synced) {}

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
    private String segment(String value) {
        if (value == null || !value.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,95}") || value.contains("..") || value.contains("--")
                || value.endsWith(".") || value.endsWith("-") || value.endsWith(".git")) throw bad("Invalid repository name or owner");
        return value;
    }
    private String type(String kind) {
        return switch (kind) {
            case "spaces" -> "space";
            case "models" -> "model";
            case "datasets" -> "dataset";
            default -> throw bad("Unsupported repository type");
        };
    }
    private HuggingFaceAccountEntity account(String id) {
        var account = accounts.findByAccountId(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        segment(account.getName());
        return account;
    }
    private HuggingFaceAccountEntity owned(String id, String owner, String name) {
        segment(owner);
        segment(name);
        var account = account(id);
        if (!account.getName().equalsIgnoreCase(owner)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Resource belongs to another namespace");
        return account;
    }
    private String resource(String kind, String owner, String name) {
        return "/api/" + kind + "/" + segment(owner) + "/" + segment(name);
    }
    private String filePath(String path) {
        if (path == null || path.isBlank() || path.length() > 4096 || path.startsWith("/") || path.indexOf('\\') >= 0
                || path.chars().anyMatch(Character::isISOControl)
                || Arrays.stream(path.split("/", -1)).anyMatch(p -> p.isEmpty() || p.equals(".") || p.equals(".."))) throw bad("Invalid file path");
        return path;
    }
    private String revision(String revision) {
        if (revision == null || revision.isBlank()) return "main";
        // Slash-containing refs are encoded as one URI path segment by the client.
        if (revision.length() > 250 || revision.contains("..") || revision.contains("\\") || revision.contains("{") || revision.contains("}") || revision.chars().anyMatch(Character::isISOControl)) throw bad("Invalid revision");
        return revision;
    }

    public List<JsonNode> list(String id, String kind) {
        type(kind);
        var a = account(id);
        return hub.list(a.getApiKey(), kind, a.getName());
    }
    public JsonNode details(String id, String kind, String owner, String name) {
        type(kind);
        var a = owned(id, owner, name);
        return hub.get(a.getApiKey(), resource(kind, owner, name));
    }
    public JsonNode refs(String id, String kind, String owner, String name) {
        type(kind);
        var a = owned(id, owner, name);
        return hub.get(a.getApiKey(), resource(kind, owner, name) + "/refs");
    }
    public List<JsonNode> files(String id, String kind, String owner, String name, String revision) {
        type(kind);
        var a = owned(id, owner, name);
        return hub.files(a.getApiKey(), kind, owner, name, revision(revision));
    }
    public Receipt create(String id, String kind, CreateRequest request) {
        var a = account(id);
        String name = segment(request.name());
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("type", type(kind));
        body.put("private", !Boolean.FALSE.equals(request.privateRepository()));
        if (kind.equals("spaces")) {
            if (request.sdk() == null || !Set.of("static", "gradio", "docker").contains(request.sdk())) throw bad("Select a supported Space SDK");
            body.put("sdk", request.sdk());
        }
        hub.write(a.getApiKey(), HttpMethod.POST, "/api/repos/create", body);
        return synchronize(id, kind, a.getName(), name);
    }
    public Receipt delete(String id, String kind, String owner, String name) {
        var a = owned(id, owner, name);
        hub.write(a.getApiKey(), HttpMethod.DELETE, "/api/repos/delete", Map.of("name", name, "organization", owner, "type", type(kind)));
        if (kind.equals("spaces")) {
            try { spaces.deleteByAccountIdAndSpaceId(id, owner + "/" + name); }
            catch (RuntimeException ex) { log.warn("Space deleted remotely; local cache cleanup failed for {}", id); return new Receipt(true, false); }
        }
        return new Receipt(true, true);
    }
    public Receipt rename(String id, String kind, String owner, String name, RenameRequest req) {
        var a = owned(id, owner, name);
        String newName = segment(req.newName());
        if (name.equalsIgnoreCase(newName)) throw bad("Choose a different repository name");
        hub.write(a.getApiKey(), HttpMethod.POST, "/api/repos/move",
                Map.of("fromRepo", owner + "/" + name, "toRepo", owner + "/" + newName, "type", type(kind)));
        if (kind.equals("spaces")) {
            Receipt receipt = synchronize(id, kind, owner, newName);
            if (!receipt.synced()) return receipt;
            try { managerInfoService.reconcileSpaceRename(id, owner + "/" + name, owner + "/" + newName); }
            catch (RuntimeException ex) { log.warn("Space renamed remotely; local cache cleanup failed for {}", id); return new Receipt(true, false); }
        }
        return new Receipt(true, true);
    }
    public Receipt visibility(String id, String kind, String owner, String name, VisibilityRequest req) {
        if (req.privateRepository() == null) throw bad("Visibility is required");
        if (!kind.equals("buckets")) type(kind);
        var a = owned(id, owner, name);
        hub.write(a.getApiKey(), HttpMethod.PUT, resource(kind, owner, name) + "/settings", Map.of("private", req.privateRepository()));
        return synchronize(id, kind, owner, name);
    }
    public Receipt lifecycle(String id, String owner, String name, String action) {
        var a = owned(id, owner, name);
        String upstream = switch (action) {
            case "stop", "pause" -> "pause";
            case "start", "resume", "wake", "restart" -> "restart";
            case "rebuild" -> "restart?factory=true";
            default -> throw bad("Unsupported Space lifecycle action");
        };
        ensureManaged(a, owner, name);
        hub.write(a.getApiKey(), HttpMethod.POST, resource("spaces", owner, name) + "/" + upstream, null);
        return synchronize(id, "spaces", owner, name);
    }
    public Receipt sleep(String id, String owner, String name, SleepRequest req) {
        var a = owned(id, owner, name);
        if (req.seconds() == null || (req.seconds() != -1 && req.seconds() <= 0)) throw bad("Sleep time must be positive seconds or -1");
        ensureManaged(a, owner, name);
        hub.write(a.getApiKey(), HttpMethod.POST, resource("spaces", owner, name) + "/sleeptime", Map.of("seconds", req.seconds()));
        return synchronize(id, "spaces", owner, name);
    }
    private void ensureManaged(HuggingFaceAccountEntity a, String owner, String name) {
        var node = hub.get(a.getApiKey(), resource("spaces", owner, name));
        if (node == null || !node.isObject()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Space metadata");
        if ("static".equalsIgnoreCase(node.path("sdk").asText())) throw bad("Static Spaces have no managed runtime");
    }
    public Receipt removeFile(String id, String kind, String owner, String name, FileRequest req) {
        var a = owned(id, owner, name);
        String path = filePath(req.path());
        if (kind.equals("buckets")) hub.deleteBucketFile(a.getApiKey(), owner, name, path);
        else {
            type(kind);
            String rev = revision(req.revision());
            verifyBranch(a, kind, owner, name, rev);
            hub.deleteRepositoryFile(a.getApiKey(), kind, owner, name, rev, path);
        }
        return synchronize(id, kind, owner, name);
    }
    private void verifyBranch(HuggingFaceAccountEntity a, String kind, String owner, String name, String branch) {
        JsonNode refs = hub.get(a.getApiKey(), resource(kind, owner, name) + "/refs");
        if (refs != null && refs.path("branches").isArray()) {
            for (JsonNode ref : refs.path("branches")) {
                if (branch.equals(ref.path("name").asText())) return;
            }
        }
        throw bad("Select an existing branch, not a tag or commit SHA");
    }

    private String newBranch(String name) {
        if (name == null || !name.matches("[A-Za-z0-9][A-Za-z0-9._/-]{0,127}")
                || name.contains("..") || name.contains("//") || name.endsWith("/") || name.endsWith(".") || name.endsWith(".lock"))
            throw bad("Invalid branch name");
        return name;
    }

    public Receipt createBranch(String id, String kind, String owner, String name, BranchRequest req) {
        type(kind);
        var a = owned(id, owner, name);
        hub.createBranch(a.getApiKey(), kind, owner, name, newBranch(req.branch()), revision(req.startingPoint()));
        return new Receipt(true, true);
    }

    public Receipt deleteBranch(String id, String kind, String owner, String name, BranchRequest req) {
        type(kind);
        var a = owned(id, owner, name);
        String branch = newBranch(req.branch());
        if ("main".equals(branch) || "master".equals(branch)) throw bad("Default branch deletion is disabled");
        verifyBranch(a, kind, owner, name, branch);
        hub.deleteBranch(a.getApiKey(), kind, owner, name, branch);
        return new Receipt(true, true);
    }

    public Receipt putTextFile(String id, String kind, String owner, String name, TextFileRequest req) {
        type(kind);
        var a = owned(id, owner, name);
        String path = filePath(req.path());
        String rev = revision(req.revision());
        if (req.content() == null || req.content().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 256 * 1024)
            throw bad("Text content is required and must be at most 256 KiB");
        verifyBranch(a, kind, owner, name, rev);
        hub.putTextFile(a.getApiKey(), kind, owner, name, rev, path, req.content());
        return synchronize(id, kind, owner, name);
    }

    private Receipt synchronize(String id, String kind, String owner, String name) {
        try {
            if (kind.equals("spaces")) spaceService.syncSpace(id, owner, name);
            if (kind.equals("buckets")) bucketService.syncBucket(id, owner, name);
            return new Receipt(true, true);
        } catch (RuntimeException ex) {
            log.warn("Hugging Face accepted {} mutation; refresh failed for account {}", kind, id);
            return new Receipt(true, false);
        }
    }
}
