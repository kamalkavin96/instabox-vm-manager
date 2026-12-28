package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceOperationsClient;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceAccess.Target;
import jakarta.annotation.PreDestroy;
import java.io.*;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.BooleanSupplier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Long-lived bounded SSE relay. Auth checks and heartbeat never recycle a healthy connection. */
@Service
public class HuggingFaceSpaceLogService {
    static final int EVENT_LIMIT = 64 * 1024;
    static final int CHECK_SECONDS = 5;
    static final int HEARTBEAT_SECONDS = 10;
    private static final long AUTH_STALE_NANOS = TimeUnit.SECONDS.toNanos(20);
    private static final int MAX_STREAMS = 8;
    private final HuggingFaceSpaceOperationsClient client;
    private final ObjectMapper mapper;
    private final ThreadPoolExecutor workers = new ThreadPoolExecutor(0, MAX_STREAMS, 30, TimeUnit.SECONDS,
            new SynchronousQueue<>(), named("hf-space-log"));
    // Every relay has one independent periodic task. A slow write cannot block all other streams.
    private final ScheduledThreadPoolExecutor timer = new ScheduledThreadPoolExecutor(MAX_STREAMS, named("hf-space-log-heartbeat"));
    private final Set<Relay> active = ConcurrentHashMap.newKeySet();

    public HuggingFaceSpaceLogService(HuggingFaceSpaceOperationsClient client, ObjectMapper mapper) {
        this.client = client;
        this.mapper = mapper;
        timer.setRemoveOnCancelPolicy(true);
    }

    public SseEmitter open(Target target, String type, int tail, BooleanSupplier authorized) {
        if (!("build".equals(type) || "run".equals(type)) || tail < 0 || tail > 500)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid log type or tail");
        // No fixed async deadline: close on actual termination, logout, revocation or disconnect.
        SseEmitter emitter = new SseEmitter(0L);
        Relay relay = new Relay(emitter, authorized);
        emitter.onCompletion(relay::close);
        emitter.onTimeout(relay::close);
        emitter.onError(error -> relay.close());
        active.add(relay);
        try { workers.execute(() -> stream(relay, target, type, tail)); }
        catch (RejectedExecutionException ex) {
            active.remove(relay);
            relay.close();
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Log streams are busy; retry later");
        }
        return emitter;
    }

    private void stream(Relay relay, Target target, String type, int tail) {
        ScheduledFuture<?> monitor = null;
        try {
            if (!relay.verify()) return;
            monitor = timer.scheduleWithFixedDelay(relay::monitor, CHECK_SECONDS, CHECK_SECONDS, TimeUnit.SECONDS);
            if (relay.closed.get()) return;
            CompletableFuture<HttpResponse<InputStream>> future = client.openLogs(target, type, tail);
            relay.pending.set(future);
            future.whenComplete((response, error) -> {
                if (response != null && relay.closed.get()) closeStream(response.body());
            });
            if (relay.closed.get()) future.cancel(true);
            // Bound connection establishment, not the active response body.
            var response = future.get(22, TimeUnit.SECONDS);
            relay.body.set(response.body());
            if (relay.closed.get()) return;
            HuggingFaceSpaceOperationsClient.check(response.statusCode());
            if (!response.headers().firstValue("Content-Type").orElse("").toLowerCase(java.util.Locale.ROOT).startsWith("text/event-stream"))
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unexpected Hugging Face log format");
            relay.send("ready", Map.of("type", type));
            try (Reader reader = new BufferedReader(new InputStreamReader(response.body(), StandardCharsets.UTF_8))) {
                StringBuilder event = new StringBuilder();
                String eventName = "";
                Pacer pacer = new Pacer();
                for (String line; !relay.closed.get() && (line = readLine(reader)) != null;) {
                    if (line.isEmpty()) {
                        if ("error".equals(eventName)) {
                            relay.problem(502, true, "Hugging Face log stream reported an error");
                            return;
                        }
                        if (event.length() > 0) {
                            // Backpressure instead of a cumulative byte/event cap that disconnects healthy streams.
                            pacer.await(event.length());
                            sendLog(relay, event.toString());
                        }
                        event.setLength(0);
                        eventName = "";
                    } else if (line.startsWith("data:") || line.equals("data")) {
                        String data = line.length() <= 5 ? "" : line.substring(5);
                        if (data.startsWith(" ")) data = data.substring(1);
                        if (event.length() + data.length() + 1 > EVENT_LIMIT) throw new IOException("Log event size limit");
                        if (event.length() > 0) event.append('\n');
                        event.append(data);
                    } else if (line.startsWith("event:")) {
                        eventName = line.substring(6).strip();
                    }
                    // Independent heartbeats cover quiet upstream streams (including those without comments).
                }
            }
        } catch (ResponseStatusException ex) {
            int status = ex.getStatusCode().value();
            relay.problem(status, status == 429 || status >= 500, ex.getReason());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (Exception ex) {
            relay.problem(502, true, "Log connection interrupted; retrying");
        } finally {
            if (monitor != null) monitor.cancel(true);
            relay.close();
            active.remove(relay);
            relay.emitter.complete();
        }
    }

    private void sendLog(Relay relay, String data) throws IOException {
        String text = data;
        String timestamp = "";
        if (data.startsWith("{")) {
            try {
                JsonNode node = mapper.readTree(data);
                if (!node.path("data").isString()) return;
                text = node.path("data").asText();
                if (node.path("timestamp").isString()) timestamp = node.path("timestamp").asText();
            } catch (Exception invalidJson) { return; }
        }
        relay.send("line", Map.of("text", text, "timestamp", timestamp));
    }

    /** Unlike BufferedReader.readLine(), refuses an arbitrarily large provider line. */
    static String readLine(Reader reader) throws IOException {
        StringBuilder line = new StringBuilder();
        for (int c; (c = reader.read()) != -1;) {
            if (c == '\n') {
                if (!line.isEmpty() && line.charAt(line.length() - 1) == '\r') line.setLength(line.length() - 1);
                return line.toString();
            }
            if (line.length() >= EVENT_LIMIT) throw new IOException("Log line size limit");
            line.append((char) c);
        }
        return line.isEmpty() ? null : line.toString();
    }

    /** Bound burst processing to ~1 MiB/s or 1000 events/s without accumulating a relay queue. */
    private static final class Pacer {
        private long due = System.nanoTime();
        void await(int chars) throws InterruptedException {
            long now = System.nanoTime();
            long delay = due - now;
            if (delay > 0) TimeUnit.NANOSECONDS.sleep(delay);
            due = Math.max(due, System.nanoTime()) + Math.max(1_000_000L, chars * 1_000_000_000L / (1024 * 1024));
        }
    }

    private static ThreadFactory named(String prefix) {
        return task -> { Thread thread = new Thread(task, prefix); thread.setDaemon(true); return thread; };
    }
    private static void closeStream(InputStream stream) {
        if (stream != null) try { stream.close(); } catch (IOException ignored) {}
    }

    private final class Relay {
        final SseEmitter emitter;
        final BooleanSupplier authorized;
        final AtomicBoolean closed = new AtomicBoolean();
        final AtomicLong lastVerified = new AtomicLong(System.nanoTime());
        final AtomicLong lastHeartbeat = new AtomicLong(System.nanoTime());
        final AtomicReference<InputStream> body = new AtomicReference<>();
        final AtomicReference<CompletableFuture<HttpResponse<InputStream>>> pending = new AtomicReference<>();
        Relay(SseEmitter emitter, BooleanSupplier authorized) { this.emitter = emitter; this.authorized = authorized; }
        boolean verify() {
            if (closed.get()) return false;
            boolean allowed;
            try { allowed = authorized.getAsBoolean(); }
            catch (RuntimeException unavailable) { allowed = false; }
            if (!allowed) {
                // Stop reading provider output immediately. The problem contains no credentials or data.
                if (closed.compareAndSet(false, true)) {
                    cancelTransport();
                    try { emitter.send(SseEmitter.event().name("problem").data(mapper.writeValueAsString(
                            Map.of("status", 401, "retryable", false, "message", "Log authorization expired or changed")))); }
                    catch (Exception ignored) {}
                    emitter.complete();
                }
                return false;
            }
            lastVerified.set(System.nanoTime());
            return !closed.get();
        }
        void monitor() {
            if (!verify()) return;
            long now = System.nanoTime();
            if (now - lastHeartbeat.get() >= TimeUnit.SECONDS.toNanos(HEARTBEAT_SECONDS)) {
                try {
                    send("heartbeat", Map.of());
                    lastHeartbeat.set(now);
                } catch (Exception disconnected) { close(); emitter.complete(); }
            }
        }
        void send(String name, Object payload) throws IOException {
            if (closed.get()) return;
            if (System.nanoTime() - lastVerified.get() > AUTH_STALE_NANOS) {
                close();
                throw new IOException("Log authorization check stalled");
            }
            emitter.send(SseEmitter.event().name(name).data(mapper.writeValueAsString(payload)));
        }
        void problem(int status, boolean retryable, String message) {
            if (!closed.get()) try {
                send("problem", Map.of("status", status, "retryable", retryable,
                        "message", message == null ? "Log stream unavailable" : message));
            } catch (Exception ignored) { close(); }
        }
        void cancelTransport() {
            var future = pending.getAndSet(null);
            if (future != null) future.cancel(true);
            closeStream(body.getAndSet(null));
        }
        void close() { closed.set(true); cancelTransport(); }
    }

    @PreDestroy
    void shutdown() {
        active.forEach(relay -> { relay.close(); relay.emitter.complete(); });
        workers.shutdownNow();
        timer.shutdownNow();
    }
}
