package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceRepositoryWorkspaceClient;
import com.kamalkavin96.backend.huggingface.client.HuggingFaceRepositoryWorkspaceClient.Repo;
import com.kamalkavin96.backend.huggingface.client.HuggingFaceHubManagementClient;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import jakarta.annotation.PreDestroy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

import java.io.*;
import java.net.http.HttpResponse;
import java.nio.*;
import java.nio.charset.*;
import java.nio.file.*;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;

@Service
public class HuggingFaceRepositoryWorkspaceService {
    public static final long MAX_UPLOAD = 5L * 1024 * 1024 * 1024;
    private static final int MAX_PREVIEW = 2 * 1024 * 1024;
    private static final int MAX_COMMIT = 8 * 1024 * 1024;
    private final HuggingFaceRepositoryWorkspaceClient client;
    private final HuggingFaceHubManagementClient hub;
    private final HuggingFaceAccountRepository accounts;
    private final ExecutorService executor = Executors.newFixedThreadPool(2);
    private final Semaphore uploads = new Semaphore(2);
    private final ConcurrentMap<String, Job> jobs = new ConcurrentHashMap<>();

    public HuggingFaceRepositoryWorkspaceService(HuggingFaceRepositoryWorkspaceClient client,
            HuggingFaceHubManagementClient hub, HuggingFaceAccountRepository accounts) {
        this.client = client; this.hub = hub; this.accounts = accounts;
    }

    public record Context(String account, Repo repo, String token) {}
    public record Preview(String type, String content, long size) {}
    public record Change(String action, String path, String content, String source) {}
    public record CommitRequest(String revision, String parentCommit, String message, String description,
                                List<Change> changes, boolean pullRequest) {}
    public record TagRequest(String revision, String tag) {}
    public record JobStatus(String id, String state, String message, JsonNode result) {}
    private static final class Job {
        final String id = UUID.randomUUID().toString();
        final String account; final Repo repo;
        volatile JobStatus status = new JobStatus(id, "uploading", "Transferring to Hugging Face", null);
        volatile long completedAt;
        Job(Context c) { account = c.account(); repo = c.repo(); }
        void finish(String state, String message, JsonNode result) {
            status = new JobStatus(id, state, message, result);
            completedAt = System.currentTimeMillis();
        }
    }

    @PreDestroy public void shutdown() { executor.shutdownNow(); }
    private static ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
    private static ResponseStatusException conflict() { return new ResponseStatusException(HttpStatus.CONFLICT, "Branch changed since files were opened. Refresh before committing."); }
    public Context context(String id, String kind, String owner, String name) {
        if (!Set.of("spaces", "models", "datasets").contains(kind) ||
                !owner.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,95}") || !name.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,95}")
                || owner.contains("..") || name.contains(".."))
            throw bad("Invalid repository");
        var account = accounts.findByAccountId(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (!owner.equalsIgnoreCase(account.getName())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Repository belongs to another namespace");
        return new Context(id, new Repo(kind, owner, name), account.getApiKey());
    }

    public String path(String p) {
        if (p == null || p.isBlank() || p.getBytes(StandardCharsets.UTF_8).length > 4096 ||
                p.indexOf('\\') >= 0 || p.chars().anyMatch(Character::isISOControl) ||
                Arrays.stream(p.split("/", -1)).anyMatch(s -> s.isEmpty() || s.equals(".") || s.equals("..") || s.equalsIgnoreCase(".git")))
            throw bad("Invalid repository path");
        return p;
    }

    private String ref(String r) {
        if (r == null || r.isBlank() || r.length() > 250 || r.contains("..") || r.contains("\\") ||
                r.startsWith("/") || r.endsWith("/") || r.chars().anyMatch(Character::isISOControl)) throw bad("Invalid revision");
        return r;
    }
    private String tagName(String tag) {
        if (tag == null || !tag.matches("[A-Za-z0-9][A-Za-z0-9._/-]{0,127}") || tag.contains("..") ||
                tag.contains("//") || tag.endsWith("/") || tag.endsWith(".") || tag.endsWith(".lock")) throw bad("Invalid tag name");
        return tag;
    }

    private void checkParent(Context c, String branch, String parent) {
        ref(branch);
        if (parent == null || !parent.matches("[a-fA-F0-9]{40}")) throw bad("A complete branch head SHA is required");
        var refs = hub.get(c.token(), "/api/" + c.repo().kind() + "/" + c.repo().owner() + "/" + c.repo().name() + "/refs");
        if (refs == null || !refs.path("branches").isArray()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Cannot verify repository branches");
        for (JsonNode b : refs.path("branches"))
            if (branch.equals(b.path("name").asText())) {
                if (!parent.equalsIgnoreCase(b.path("targetCommit").asText())) throw conflict();
                return;
            }
        throw bad("Select a writable branch");
    }
    private String message(String s) {
        if (s == null || s.isBlank() || s.length() > 200 || s.chars().anyMatch(Character::isISOControl)) throw bad("Commit message must be one line (1–200 characters)");
        return s.trim();
    }

    public Preview preview(Context c, String revision, String file) {
        byte[] bytes = client.read(c.token(), c.repo(), ref(revision), path(file), MAX_PREVIEW);
        String b64 = Base64.getEncoder().encodeToString(bytes);
        if (bytes.length >= 8 && bytes[0] == (byte)0x89 && bytes[1] == 0x50 && bytes[2] == 0x4e && bytes[3] == 0x47)
            return new Preview("image/png", b64, bytes.length);
        if (bytes.length >= 3 && bytes[0] == (byte)0xff && bytes[1] == (byte)0xd8 && bytes[2] == (byte)0xff)
            return new Preview("image/jpeg", b64, bytes.length);
        if (bytes.length >= 6 && new String(bytes, 0, 6, StandardCharsets.US_ASCII).matches("GIF8[79]a"))
            return new Preview("image/gif", b64, bytes.length);
        if (bytes.length >= 12 && new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF") &&
                new String(bytes, 8, 4, StandardCharsets.US_ASCII).equals("WEBP"))
            return new Preview("image/webp", b64, bytes.length);
        try {
            String text = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(bytes)).toString();
            if (text.chars().noneMatch(ch -> Character.isISOControl(ch) && ch != '\r' && ch != '\n' && ch != '\t' && ch != '\f'))
                return new Preview("text", text, bytes.length);
        } catch (CharacterCodingException ignored) {}
        return new Preview("binary", "", bytes.length);
    }

    public HttpResponse<InputStream> download(Context c, String revision, String file) {
        return client.open(c.token(), c.repo(), ref(revision), path(file));
    }

    public record PullRequestAction(String action, String comment) {}
    public JsonNode pullRequests(Context c,int page) { return client.pullRequests(c.token(),c.repo(),page); }
    public JsonNode pullRequest(Context c,int number) { return client.pullRequest(c.token(),c.repo(),number); }
    public JsonNode updatePullRequest(Context c,int number,PullRequestAction request) {
        if(request.action()==null || (request.comment()!=null && request.comment().length()>10000)) throw bad("Invalid pull request action");
        return client.updatePullRequest(c.token(),c.repo(),number,request.action(),request.comment());
    }
    public Map<String,String> logs(Context c, String type) { return Map.of("text", client.logs(c.token(), c.repo(), type)); }

    public List<JsonNode> history(Context c, String revision) { return client.history(c.token(), c.repo(), ref(revision)); }
    public JsonNode tag(Context c, TagRequest req, boolean delete) {
        return client.tag(c.token(), c.repo(), delete ? "main" : ref(req.revision()), tagName(req.tag()), delete);
    }

    public JsonNode commit(Context c, CommitRequest req) {
        String summary = message(req.message());
        String description = req.description() == null ? "" : req.description();
        if (description.length() > 10000 || req.changes() == null || req.changes().isEmpty() || req.changes().size() > 100)
            throw bad("Commit must contain 1–100 operations and a description of at most 10,000 characters");
        checkParent(c, req.revision(), req.parentCommit());
        List<Map<String,Object>> ops = new ArrayList<>();
        Set<String> touched = new HashSet<>();
        long total = 0;
        // Verify metadata at an immutable commit for copy/move operations.
        List<JsonNode> tree = null;
        for (Change ch : req.changes()) {
            String p = path(ch.path());
            if (!touched.add(p)) throw bad("Duplicate change path");
            if ("delete".equals(ch.action())) {
                ops.add(Map.of("key", "deletedFile", "value", Map.of("path", p)));
            } else if ("put".equals(ch.action())) {
                if (ch.content() == null) throw bad("Missing file contents");
                byte[] bytes = ch.content().getBytes(StandardCharsets.UTF_8);
                total += bytes.length;
                if (bytes.length > MAX_PREVIEW || total > MAX_COMMIT) throw bad("Text commit limit is 2 MiB per file and 8 MiB total");
                String mode = client.mode(c.token(), c.repo(), req.revision(), p, bytes.length, Arrays.copyOf(bytes, Math.min(512, bytes.length)));
                if (!mode.equals("regular")) throw bad("This path requires LFS; upload the file using the Upload action");
                ops.add(client.regular(p, bytes));
            } else if ("copy".equals(ch.action()) || "move".equals(ch.action())) {
                String source = path(ch.source());
                if (p.equals(source)) throw bad("Choose a different destination");
                if (tree == null) tree = hub.files(c.token(), c.repo().kind(), c.repo().owner(), c.repo().name(), req.parentCommit());
                if (tree.stream().anyMatch(f -> p.equals(f.path("path").asText()))) throw bad("Destination already exists");
                var entry = tree.stream().filter(f -> source.equals(f.path("path").asText()) && "file".equals(f.path("type").asText()))
                        .findFirst().orElseThrow(() -> bad("Source file not found"));
                JsonNode lfs = entry.path("lfs");
                String oid = lfs.path("oid").asText();
                if (oid.matches("[a-fA-F0-9]{64}") && lfs.path("size").asLong(-1) >= 0)
                    ops.add(client.lfs(p, oid, lfs.path("size").asLong()));
                else {
                    byte[] bytes = client.read(c.token(), c.repo(), req.parentCommit(), source, MAX_PREVIEW);
                    total += bytes.length;
                    if (total > MAX_COMMIT) throw bad("Copy exceeds regular commit size limit");
                    String mode = client.mode(c.token(), c.repo(), req.revision(), p, bytes.length, Arrays.copyOf(bytes, Math.min(512, bytes.length)));
                    if (!mode.equals("regular")) throw bad("Destination requires LFS; use upload");
                    ops.add(client.regular(p, bytes));
                }
                if ("move".equals(ch.action())) {
                    if (!touched.add(source)) throw bad("Duplicate source change");
                    ops.add(Map.of("key", "deletedFile", "value", Map.of("path", source)));
                }
            } else throw bad("Unknown file operation");
        }
        return client.commit(c.token(), c.repo(), req.revision(), req.parentCommit(), summary, description, ops, req.pullRequest());
    }

    public JobStatus upload(Context c, String revision, String parent, String file, String summary, long size, InputStream body) {
        String p = path(file), msg = message(summary);
        if (size < 0 || size > MAX_UPLOAD) throw new ResponseStatusException(HttpStatus.valueOf(413), "File must be no larger than 5 GiB");
        checkParent(c, revision, parent);
        jobs.entrySet().removeIf(e -> e.getValue().completedAt > 0 && System.currentTimeMillis() - e.getValue().completedAt > 3600000);
        if (jobs.size() >= 100 || !uploads.tryAcquire()) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Upload capacity is busy. Try again later.");
        Path staged = null;
        boolean handedOff = false;
        try {
            staged = Files.createTempFile("hf-repository-", ".upload");
            if (Files.getFileStore(staged).getUsableSpace() < size + 64L * 1024 * 1024)
                throw new ResponseStatusException(HttpStatus.INSUFFICIENT_STORAGE, "Not enough temporary disk space");
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            long written = 0;
            byte[] buffer = new byte[1024 * 1024];
            try (var out = Files.newOutputStream(staged)) {
                for (int n; (n = body.read(buffer)) != -1;) {
                    written += n;
                    if (written > size || written > MAX_UPLOAD) throw bad("Upload size differs from declared size");
                    out.write(buffer, 0, n); sha.update(buffer, 0, n);
                }
            }
            if (written != size) throw bad("Incomplete upload");
            String oid = HexFormat.of().formatHex(sha.digest());
            Path tmp = staged;
            Job job = new Job(c);
            jobs.put(job.id, job);
            try {
                executor.execute(() -> publish(c, revision, parent, p, msg, size, oid, tmp, job));
            } catch (RejectedExecutionException ex) { jobs.remove(job.id); throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Upload worker unavailable"); }
            handedOff = true; // Worker owns the temp file and semaphore.
            return job.status;
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not stage upload");
        } finally {
            if (!handedOff) {
                if (staged != null) try { Files.deleteIfExists(staged); } catch (IOException ignored) {}
                uploads.release();
            }
        }
    }

    private void publish(Context c, String revision, String parent, String path, String message,
                         long size, String oid, Path file, Job job) {
        try {
            checkParent(c, revision, parent);
            byte[] sample;
            try (var in = Files.newInputStream(file)) { sample = in.readNBytes(512); }
            String mode = client.mode(c.token(), c.repo(), revision, path, size, sample);
            Map<String,Object> op;
            if ("regular".equals(mode)) {
                if (size > MAX_COMMIT) throw bad("Large file is not LFS-tracked; commit an appropriate .gitattributes rule, then retry");
                op = client.regular(path, Files.readAllBytes(file));
            } else {
                client.uploadLfs(c.token(), c.repo(), revision, file, oid, size);
                op = client.lfs(path, oid, size);
            }
            job.status = new JobStatus(job.id, "committing", "Creating repository commit", null);
            var result = client.commit(c.token(), c.repo(), revision, parent, message, "", List.of(op), false);
            job.finish("succeeded", "File committed", result);
        } catch (Exception ex) {
            job.finish("failed", ex instanceof ResponseStatusException r ? r.getReason() : "Upload failed; refresh repository and retry if required", null);
        } finally {
            try { Files.deleteIfExists(file); } catch (IOException ignored) {}
            uploads.release();
        }
    }

    public JobStatus status(Context c, String id) {
        Job j = jobs.get(id);
        if (j == null || !j.account.equals(c.account()) || !j.repo.equals(c.repo()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Upload job not found or expired");
        return j.status;
    }
}
