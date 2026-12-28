package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceOperationsClient;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceAccess.Target;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Validates entire batch before any provider mutation; never persists or returns submitted values. */
@Service
public class HuggingFaceSpaceEnvironmentService {
    public static final int MAX_BODY = 512 * 1024;
    public static final int MAX_ENTRIES = 100;
    public static final int MAX_VALUE = 16 * 1024;
    private static final Pattern KEY = Pattern.compile("[A-Za-z_][A-Za-z0-9_]{0,127}");
    private final HuggingFaceSpaceOperationsClient client;
    private final ObjectMapper mapper;
    private final Semaphore requests = new Semaphore(8);
    private final ReentrantLock[] locks = new ReentrantLock[64];

    public HuggingFaceSpaceEnvironmentService(HuggingFaceSpaceOperationsClient client, ObjectMapper mapper) {
        this.client = client;
        this.mapper = mapper;
        Arrays.setAll(locks, i -> new ReentrantLock());
    }

    public record Entry(String kind, String key, String value) {
        @Override public String toString() { return "Entry[redacted]"; }
    }
    public record Variable(String key, String value) {
        @Override public String toString() { return "Variable[redacted]"; }
    }
    public record Secret(String key) {}
    public record Environment(List<Variable> variables, List<Secret> secrets) {}
    public record EntryResult(String kind, String key, String status, String message) {}
    public record BulkResult(List<EntryResult> results) {}

    public Environment list(Target target) {
        acquire();
        try {
            List<Variable> variables = new ArrayList<>();
            List<Secret> secrets = new ArrayList<>();
            for (var pair : client.list(target, "VARIABLE").properties()) {
                JsonNode value = pair.getValue().path("value");
                variables.add(new Variable(pair.getKey(), value.isString() ? value.asText() : ""));
            }
            // Project the provider payload explicitly. Never return secret values, descriptions or raw JSON.
            for (var pair : client.list(target, "SECRET").properties()) secrets.add(new Secret(pair.getKey()));
            variables.sort(Comparator.comparing(Variable::key));
            secrets.sort(Comparator.comparing(Secret::key));
            return new Environment(variables, secrets);
        } finally { requests.release(); }
    }

    public List<Entry> parse(byte[] body) {
        if (body.length > MAX_BODY) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Import exceeds 512 KiB");
        try {
            JsonNode root = mapper.readTree(body);
            if (root == null || !root.isObject() || root.size() != 1 || !root.path("entries").isArray())
                throw bad("Expected an entries array");
            List<Entry> entries = new ArrayList<>();
            for (JsonNode node : root.path("entries")) {
                if (!node.isObject() || node.size() != 3 || !node.path("kind").isString()
                        || !node.path("key").isString() || !node.path("value").isString())
                    throw bad("Each entry requires kind, key and string value");
                entries.add(new Entry(node.path("kind").asText(), node.path("key").asText(), node.path("value").asText()));
            }
            validate(entries);
            return entries;
        } catch (ResponseStatusException ex) { throw ex; }
        catch (Exception ex) { throw bad("Invalid environment request JSON"); }
    }

    public static void validate(List<Entry> entries) {
        if (entries == null || entries.isEmpty() || entries.size() > MAX_ENTRIES)
            throw bad("Provide 1 to 100 entries");
        Set<String> keys = new HashSet<>();
        long size = 0;
        for (Entry e : entries) {
            if (e == null || !("VARIABLE".equals(e.kind()) || "SECRET".equals(e.kind()))
                    || e.key() == null || !KEY.matcher(e.key()).matches() || e.value() == null
                    || e.value().indexOf(0) >= 0)
                throw bad("Invalid kind, environment name or value");
            if (!keys.add(e.key())) throw bad("Duplicate environment names are not allowed");
            int bytes = e.value().getBytes(StandardCharsets.UTF_8).length;
            if (bytes > MAX_VALUE) throw bad("Each value must be at most 16 KiB");
            size += bytes + e.key().length();
            if (size > MAX_BODY / 2) throw bad("Total environment data must be at most 256 KiB");
        }
    }

    public BulkResult upsert(Target target, List<Entry> entries) {
        validate(entries);
        acquire();
        ReentrantLock lock = locks[Math.floorMod(target.repoId().toLowerCase(Locale.ROOT).hashCode(), locks.length)];
        if (!lock.tryLock()) {
            requests.release();
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An environment update is in progress; retry later");
        }
        try {
            // Prevent unbounded bulk lifetime. Last in-flight request is allowed to finish.
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(90);
            boolean stop = false;
            List<EntryResult> result = new ArrayList<>();
            for (Entry item : entries) {
                if (stop || System.nanoTime() >= deadline || Thread.currentThread().isInterrupted()) {
                    result.add(new EntryResult(item.kind(), item.key(), "NOT_ATTEMPTED", "Batch stopped; retry separately"));
                    continue;
                }
                var update = client.upsert(target, item.kind(), item.key(), item.value());
                result.add(new EntryResult(item.kind(), item.key(), update.status(), update.message()));
                stop = update.stop();
            }
            return new BulkResult(List.copyOf(result));
        } finally { lock.unlock(); requests.release(); }
    }

    private void acquire() {
        if (!requests.tryAcquire()) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Environment operations are busy; retry later");
    }
    private static ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
}
