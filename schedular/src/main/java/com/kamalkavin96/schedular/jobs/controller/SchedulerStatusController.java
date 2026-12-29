package com.kamalkavin96.schedular.jobs.controller;

import com.sun.management.OperatingSystemMXBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringBootVersion;
import org.springframework.boot.health.actuate.endpoint.HealthEndpoint;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/status")
public class SchedulerStatusController {

    private final HealthEndpoint healthEndpoint;
    private final String apiKey;
    private final boolean executionEnabled;
    private final long controlPollMs;

    private Snapshot cached;

    public SchedulerStatusController(
            HealthEndpoint healthEndpoint,
            @Value("${SCHEDULER_STATUS_API_KEY:}") String apiKey,
            @Value("${scheduler.execution-enabled:false}") boolean executionEnabled,
            @Value("${scheduler.control-poll-ms:3000}") long controlPollMs
    ) {
        this.healthEndpoint = healthEndpoint;
        this.apiKey = apiKey;
        this.executionEnabled = executionEnabled;
        this.controlPollMs = controlPollMs;
        
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> status(
            @RequestHeader(
                    value = "X-API-Key",
                    required = false
            ) String suppliedKey
    ) {

        if (apiKey.isBlank()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }

        if (suppliedKey == null || !MessageDigest.isEqual(
                apiKey.getBytes(StandardCharsets.UTF_8),
                suppliedKey.getBytes(StandardCharsets.UTF_8)
        )) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Snapshot snapshot = getSnapshot();

        return ResponseEntity
                .status(snapshot.healthy()
                        ? HttpStatus.OK
                        : HttpStatus.SERVICE_UNAVAILABLE)
                .cacheControl(CacheControl.noStore())
                .body(snapshot.data());
    }

    private synchronized Snapshot getSnapshot() {

        // Cache measurements for five seconds to avoid
        // repeated expensive health checks.
        if (cached != null &&
                System.nanoTime() - cached.createdAt()
                        < 5_000_000_000L) {
            return cached;
        }

        Runtime runtime = Runtime.getRuntime();

        var runtimeBean = ManagementFactory.getRuntimeMXBean();

        var osBean = ManagementFactory.getOperatingSystemMXBean();

        Map<String, Object> cpu = new LinkedHashMap<>();

        cpu.put("availableProcessors",
                runtime.availableProcessors());

        Map<String, Object> memory = new LinkedHashMap<>();

        if (osBean instanceof OperatingSystemMXBean os) {

            cpu.put("systemUsagePercent",
                    percentage(os.getCpuLoad()));

            cpu.put("processUsagePercent",
                    percentage(os.getProcessCpuLoad()));

            long total = os.getTotalMemorySize();
            long free = os.getFreeMemorySize();

            memory.put("totalBytes", total);
            memory.put("freeBytes", free);

            if (total > 0 && free >= 0) {
                memory.put("usedBytes", Math.max(0, total - free));

                memory.put("usagePercent",
                        percentage((double) (total - free) / total));
            }
        }

        Map<String, Object> storage = new LinkedHashMap<>();

        try {
            var fileStore = Files.getFileStore(Path.of("."));

            long total = fileStore.getTotalSpace();
            long unallocated = fileStore.getUnallocatedSpace();
            long usable = fileStore.getUsableSpace();

            storage.put("scope", "application-filesystem");
            storage.put("totalBytes", total);
            storage.put("usedBytes", Math.max(0, total - unallocated));
            storage.put("availableBytes", usable);

            storage.put("usagePercent",
                    total > 0
                            ? percentage((double) (total - unallocated) / total)
                            : null);

        } catch (Exception exception) {
            storage.put("status", "UNAVAILABLE");
        }

        long heapUsed = runtime.totalMemory() - runtime.freeMemory();

        Map<String, Object> jvm = new LinkedHashMap<>();

        jvm.put("javaVersion", Runtime.version().toString());
        jvm.put("springBootVersion", SpringBootVersion.getVersion());
        jvm.put("heapUsedBytes", heapUsed);
        jvm.put("heapCommittedBytes", runtime.totalMemory());
        jvm.put("heapMaxBytes", runtime.maxMemory());
        jvm.put("uptimeSeconds", runtimeBean.getUptime() / 1000);

        String healthStatus;

        try {
            healthStatus = healthEndpoint.health()
                    .getStatus()
                    .getCode();
        } catch (RuntimeException exception) {
            healthStatus = "UNKNOWN";
        }

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("service", "job-scheduler");
        response.put("timestamp", Instant.now().toString());
        response.put("status", healthStatus);

        response.put("health", Map.of(
                "status", healthStatus,
                "endpoint", "/actuator/health"
        ));

        response.put("scheduler", Map.of(
                "executionEnabled", executionEnabled,
                "controlPollMs", controlPollMs
        ));

        response.put("cpu", cpu);
        response.put("memory", memory);
        response.put("storage", storage);
        response.put("jvm", jvm);

        response.put("api", Map.of(
                "version", "v1",
                "liveness", "GET /",
                "health", "GET /actuator/health",
                "systemStatus", "GET /api/v1/status",
                "authentication", "X-API-Key"
        ));

        cached = new Snapshot(
                System.nanoTime(),
                response,
                "UP".equals(healthStatus)
        );

        return cached;
    }

    private static Double percentage(double value) {
        if (!Double.isFinite(value) || value < 0) {
            return null;
        }

        return Math.round(value * 10000.0) / 100.0;
    }

    private record Snapshot(
            long createdAt,
            Map<String, Object> data,
            boolean healthy
    ) {}
}