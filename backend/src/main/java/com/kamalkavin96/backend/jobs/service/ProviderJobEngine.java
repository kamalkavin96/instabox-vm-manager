package com.kamalkavin96.backend.jobs.service;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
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
    private volatile boolean ready;
    private volatile boolean closed;

    public ProviderJobEngine(ProviderJobStore store, List<ProviderJobProcessor> processors) {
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
        for (var processor : processors.values()) store.ensure(processor);
        ready = true;
        reconcile();
    }

    @Scheduled(fixedDelay = 30000, initialDelay = 30000)
    public void reconcile() {
        if (!ready || closed) return;
        try {
            Set<String> enabled = new HashSet<>(store.enabledProviders());
            for (String provider : enabled) {
                if (processors.values().stream().noneMatch(p -> p.provider().equals(provider))) continue;
                workers.compute(provider, (key, existing) -> {
                    if (closed) return existing;
                    if (existing != null) { existing.wake(); return existing; }
                    var worker = new Worker(key);
                    worker.thread.start();
                    return worker;
                });
            }
            workers.forEach((provider, worker) -> {
                if (!enabled.contains(provider)) worker.stop();
            });
        } catch (RuntimeException error) {
            log.warn("Provider job reconciliation failed: {}", error.getClass().getSimpleName());
        }
    }

    /** Invoked after configuration commits; no waiting for the scheduled reconciliation. */
    public void changed() { reconcile(); }

    @PreDestroy
    public void shutdown() {
        closed = true;
        workers.values().forEach(Worker::stop);
        // Do not interrupt a provider mutation: its durable intent is recoverable.
        var deadline = System.nanoTime() + Duration.ofSeconds(5).toNanos();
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

        Worker(String provider) {
            this.provider = provider;
            this.thread = Thread.ofVirtual().name("provider-job-" + provider + "-" + owner.substring(0, 8)).unstarted(this);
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
                        var jobs = store.enabledJobs(provider);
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
