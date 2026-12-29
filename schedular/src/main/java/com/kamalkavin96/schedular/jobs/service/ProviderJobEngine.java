package com.kamalkavin96.schedular.jobs.service;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.LockSupport;

/**
 * One on-demand virtual thread per enabled provider per process.
 * Shared lightweight reconciliation runs even with no jobs, but creates no
 * provider thread until a job is enabled. Explicit job leases fence replicas.
 */
@Component @Slf4j
public class ProviderJobEngine {
    private final ProviderJobStore store;
    private final Map<String, ProviderJobProcessor> processors;
    private final Map<String, Worker> workers = new ConcurrentHashMap<>();
    private final boolean executionEnabled;
    private volatile boolean ready;
    private volatile boolean closed;

    public ProviderJobEngine(ProviderJobStore store, List<ProviderJobProcessor> processors,
                             @Value("${scheduler.execution-enabled:false}") boolean executionEnabled) {
        this.executionEnabled = executionEnabled;
        this.store = store;
        Map<String, ProviderJobProcessor> map = new HashMap<>();
        for (var processor : processors) {
            if (map.putIfAbsent(processor.id(), processor) != null)
                throw new IllegalStateException("Duplicate provider job: " + processor.id());
        }
        this.processors = Map.copyOf(map);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        if (!executionEnabled) { log.info("Scheduler execution disabled by configuration"); return; }
        for (var processor : processors.values()) store.ensure(processor);
        ready = true;
        reconcile();
    }

    @Scheduled(fixedDelayString = "${scheduler.control-poll-ms:3000}", initialDelayString = "${scheduler.control-poll-ms:3000}")
    public void reconcile() {
        if (!ready || closed) return;
        try {
            Map<String, Map<String, Long>> enabled = new HashMap<>();
            for (var control : store.enabledControls()) {
                if (!processors.containsKey(control.id())) continue;
                enabled.computeIfAbsent(control.provider(), ignored -> new HashMap<>())
                        .put(control.id(), control.revision());
            }
            for (var entry : enabled.entrySet()) {
                String provider = entry.getKey();
                Map<String,Long> revisions = Map.copyOf(entry.getValue());
                workers.compute(provider, (key, existing) -> {
                    if (closed) return existing;
                    if (existing != null) { existing.update(revisions); return existing; }
                    var worker = new Worker(key, revisions);
                    worker.thread.start();
                    return worker;
                });
            }
            workers.forEach((provider, worker) -> {
                if (!enabled.containsKey(provider)) worker.stop();
            });
        } catch (RuntimeException error) {
            log.warn("Provider job reconciliation failed: {}", error.getClass().getSimpleName());
        }
    }

    @PreDestroy
    public void shutdown() {
        closed = true;
        workers.values().forEach(Worker::stop);
        // Do not interrupt a provider mutation: its durable intent is recoverable.
        var deadline = System.nanoTime() + Duration.ofSeconds(100).toNanos();
        for (var worker : List.copyOf(workers.values())) {
            long left = deadline - System.nanoTime();
            if (left <= 0) break;
            try { worker.thread.join(Duration.ofNanos(left)); }
            catch (InterruptedException interrupted) { Thread.currentThread().interrupt(); break; }
        }
    }

    private final class Worker implements Runnable {
        private final String provider;
        private final String owner = UUID.randomUUID().toString();
        private final Thread thread;
        private volatile boolean stopping;
        private volatile Map<String,Long> revisions;

        Worker(String provider, Map<String,Long> revisions) {
            this.provider = provider;
            this.revisions = revisions;
            this.thread = Thread.ofVirtual().name("provider-job-" + provider + "-" + owner.substring(0, 8)).unstarted(this);
        }

        void update(Map<String,Long> latest) {
            if (!latest.equals(revisions)) { revisions=latest; wake(); }
        }
        void wake() { LockSupport.unpark(thread); }
        void stop() { stopping = true; wake(); }

        @Override public void run() {
            log.info("Provider job worker started: {}", provider);
            try {
                while (!stopping && !closed) {
                    Instant wakeAt = Instant.now().plusSeconds(30);
                    try {
                        store.releaseDisabled(provider, owner);
                        var jobs = store.enabledJobs(provider).stream().filter(processors::containsKey).toList();
                        if (jobs.isEmpty()) break;
                        for (String id : jobs) {
                            if (stopping || closed) break;
                            var processor = processors.get(id);
                            if (processor == null) continue;
                            var claim = store.claim(id, owner, thread.getName());
                            if (claim == null) continue; // another replica owns the lease
                            var job = claim.job();
                            if (!claim.due()) {
                                if (job.nextRunAt() != null && job.nextRunAt().isBefore(wakeAt)) wakeAt = job.nextRunAt();
                                continue;
                            }
                            ProviderJobProcessor.Result result = null;
                            String failure = null;
                            try {
                                var context = new ProviderJobProcessor.Context(id, job.configRevision(), job.config(),
                                        () -> !stopping && !closed && store.renew(id, job.configRevision(), owner));
                                if (context.active()) result = processor.run(context);
                            } catch (RuntimeException error) {
                                failure = "Job processing failed: " + error.getClass().getSimpleName();
                                log.warn("Job {} failed: {}", id, error.getClass().getSimpleName());
                            }
                            store.finish(id, job.configRevision(), owner, result, failure);
                            if (result != null && result.nextRunAt() != null) {
                                Instant next = result.nextRunAt();
                                Instant current = Instant.now();
                                if (!next.isAfter(current)) next = current.plusSeconds(1);
                                if (next.isBefore(wakeAt)) wakeAt = next;
                            }
                        }
                    } catch (RuntimeException error) {
                        log.warn("Provider worker {} temporarily unavailable: {}", provider, error.getClass().getSimpleName());
                        wakeAt = Instant.now().plusSeconds(30);
                    }
                    if (!stopping && !closed) {
                        long ms = Math.max(100, Math.min(30000, Duration.between(Instant.now(), wakeAt).toMillis()));
                        LockSupport.parkNanos(Duration.ofMillis(ms).toNanos());
                        if (Thread.currentThread().isInterrupted()) break;
                    }
                }
            } finally {
                try { store.release(provider, owner); }
                catch (RuntimeException exception) { log.warn("Lease release deferred to expiry: {}", provider); }
                workers.remove(provider, this);
                log.info("Provider job worker stopped: {}", provider);
            }
        }
    }
}
