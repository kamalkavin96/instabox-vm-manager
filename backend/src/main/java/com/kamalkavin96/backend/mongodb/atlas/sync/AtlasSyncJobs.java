package com.kamalkavin96.backend.mongodb.atlas.sync;

import com.kamalkavin96.backend.mongodb.atlas.account.service.AtlasAccountSyncService;
import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import jakarta.annotation.PreDestroy;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@lombok.extern.slf4j.Slf4j
@RestController
@RequestMapping(AtlasConstants.API_BASE_PATH + "/sync-jobs")
public class AtlasSyncJobs {
    public record Job(UUID id, Instant startedAt, Instant finishedAt, int completed, int total,
                      int failed, int partial, AtlasSyncStatus status) {}

    private final AtlasAccountSyncService service;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ArrayDeque<Job> history = new ArrayDeque<>();
    private Job active;

    public AtlasSyncJobs(AtlasAccountSyncService service) {
        this.service = service;
    }

    @GetMapping
    public synchronized List<Job> list() {
        var jobs = new ArrayDeque<>(history);
        if (active != null) jobs.addFirst(active);
        return List.copyOf(jobs);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public synchronized Job start() {
        if (active != null || worker.isShutdown()) {
            throw new AtlasConflictException("An Atlas inventory sync is already running or unavailable");
        }
        active = new Job(UUID.randomUUID(), Instant.now(), null, 0, 0, 0, 0, AtlasSyncStatus.SYNCING);
        worker.execute(this::run);
        return active;
    }

    private synchronized void progress(int completed, int total) {
        active = new Job(active.id(), active.startedAt(), null, completed, total, 0, 0, AtlasSyncStatus.SYNCING);
    }

    private void run() {
        int failed = 0;
        int partial = 0;
        AtlasSyncStatus status = AtlasSyncStatus.FAILED;
        try {
            var results = service.syncAllAccounts(this::progress);
            for (var result : results) {
                if (result.syncStatus() == AtlasSyncStatus.PARTIAL_SUCCESS) partial++;
                else if (result.syncStatus() != AtlasSyncStatus.SUCCESS) failed++;
            }
            status = failed + partial == 0 ? AtlasSyncStatus.SUCCESS
                    : failed == results.size() ? AtlasSyncStatus.FAILED : AtlasSyncStatus.PARTIAL_SUCCESS;
        } catch (RuntimeException failure) {
            log.warn("Atlas background sync stopped: type={}", failure.getClass().getSimpleName());
        } finally {
            synchronized (this) {
                history.addFirst(new Job(active.id(), active.startedAt(), Instant.now(), active.completed(),
                        active.total(), failed, partial, status));
                if (history.size() > 20) history.removeLast();
                active = null;
            }
        }
    }

    @PreDestroy
    synchronized void stop() {
        worker.shutdown();
    }
}
