package com.kamalkavin96.backend.jobs.service;

import com.kamalkavin96.backend.jobs.entity.ProviderJobEntity;
import com.kamalkavin96.backend.jobs.repository.ProviderJobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ProviderJobStore {
    private final ProviderJobRepository repository;
    private static final long LEASE_SECONDS = 180;

    public record Snapshot(String id, String provider, String jobKey, boolean enabled,
                           Map<String, Object> config, long configRevision, Instant nextRunAt,
                           String status, String workerName, Instant heartbeatAt, Instant leaseUntil,
                           Instant lastStartedAt, Instant lastFinishedAt, String lastError,
                           long runCount, int lastProcessedCount, Instant updatedAt) {}

    public record Claim(Snapshot job, boolean due) {}

    @Transactional
    public void ensure(ProviderJobProcessor processor) {
        repository.seed(processor.id(), processor.provider(), processor.jobKey());
        var row = locked(processor.id());
        if (row.getConfig().isEmpty()) row.setConfig(Map.copyOf(processor.defaults()));
    }

    @Transactional(readOnly = true)
    public Snapshot get(String id) { return snapshot(repository.findById(id).orElseThrow()); }

    @Transactional(readOnly = true)
    public List<Snapshot> list(String provider) { return repository.findByProviderOrderByJobKey(provider).stream().map(this::snapshot).toList(); }

    @Transactional
    public List<String> enabledProviders() {
        repository.clearExpiredDisabled(Instant.now());
        return repository.enabledProviders();
    }

    @Transactional(readOnly = true)
    public List<String> enabledJobs(String provider) {
        return repository.findByProviderAndEnabledTrueOrderByJobKey(provider).stream().map(ProviderJobEntity::getId).toList();
    }

    @Transactional
    public Snapshot configure(String id, long expectedRevision, boolean enabled, Map<String, Object> config) {
        var row = locked(id);
        if (row.getConfigRevision() != expectedRevision)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Job configuration changed; refresh and try again");
        var now = Instant.now();
        row.setConfig(Map.copyOf(config));
        row.setConfigRevision(row.getConfigRevision() + 1);
        row.setEnabled(enabled);
        row.setUpdatedAt(now);
        row.setNextRunAt(enabled ? now : null);
        row.setStatus(enabled ? "WAITING" : (row.getWorkerOwner() == null ? "DISABLED" : "STOPPING"));
        return snapshot(row);
    }

    /** A target change wakes the job and invalidates any in-flight planning snapshot. */
    @Transactional
    public void wake(String id) {
        var row = locked(id);
        row.setConfigRevision(row.getConfigRevision() + 1);
        row.setUpdatedAt(Instant.now());
        if (row.isEnabled()) row.setNextRunAt(Instant.now());
    }

    @Transactional
    public Claim claim(String id, String owner, String worker) {
        var row = locked(id);
        var now = Instant.now();
        if (!row.isEnabled()) return null;
        if (row.getWorkerOwner() != null && !owner.equals(row.getWorkerOwner())
                && row.getLeaseUntil() != null && row.getLeaseUntil().isAfter(now)) return null;
        row.setWorkerOwner(owner);
        row.setWorkerName(worker);
        row.setLeaseUntil(now.plusSeconds(LEASE_SECONDS));
        row.setHeartbeatAt(now);
        boolean due = row.getNextRunAt() == null || !row.getNextRunAt().isAfter(now);
        row.setStatus(due ? "RUNNING" : "WAITING");
        if (due) row.setLastStartedAt(now);
        return new Claim(snapshot(row), due);
    }

    @Transactional
    public boolean renew(String id, long revision, String owner) {
        var row = locked(id);
        var now = Instant.now();
        if (!row.isEnabled() || row.getConfigRevision() != revision || !owner.equals(row.getWorkerOwner())
                || row.getLeaseUntil() == null || !row.getLeaseUntil().isAfter(now)) return false;
        row.setHeartbeatAt(now);
        row.setLeaseUntil(now.plusSeconds(LEASE_SECONDS));
        return true;
    }

    @Transactional
    public void finish(String id, long revision, String owner, ProviderJobProcessor.Result result, String error) {
        var row = locked(id);
        if (!row.isEnabled() || row.getConfigRevision() != revision || !owner.equals(row.getWorkerOwner())) return;
        var now = Instant.now();
        row.setLastFinishedAt(now);
        row.setRunCount(row.getRunCount() + 1);
        row.setLastProcessedCount(result == null ? 0 : result.processedCount());
        row.setLastError(error);
        row.setStatus(error == null ? "WAITING" : "BACKOFF");
        row.setNextRunAt(result == null || result.nextRunAt() == null ? now.plusSeconds(60)
                : !result.nextRunAt().isAfter(now) ? now.plusSeconds(1) : result.nextRunAt());
    }

    @Transactional
    public void release(String provider, String owner) { releaseMatching(provider, owner, false); }

    @Transactional
    public void releaseDisabled(String provider, String owner) { releaseMatching(provider, owner, true); }

    private void releaseMatching(String provider, String owner, boolean disabledOnly) {
        for (var candidate : repository.findByProviderAndWorkerOwner(provider, owner)) {
            var row = locked(candidate.getId());
            if (!owner.equals(row.getWorkerOwner()) || (disabledOnly && row.isEnabled())) continue;
            row.setWorkerOwner(null);
            row.setWorkerName(null);
            row.setLeaseUntil(null);
            row.setStatus(row.isEnabled() ? "WAITING" : "DISABLED");
        }
    }

    private ProviderJobEntity locked(String id) {
        return repository.lock(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
    }

    private Snapshot snapshot(ProviderJobEntity row) {
        var now = Instant.now();
        boolean expired = row.getLeaseUntil() != null && !row.getLeaseUntil().isAfter(now);
        String status = expired ? (row.isEnabled() ? "RECOVERING" : "DISABLED") : row.getStatus();
        return new Snapshot(row.getId(), row.getProvider(), row.getJobKey(), row.isEnabled(),
                Map.copyOf(row.getConfig()), row.getConfigRevision(), row.getNextRunAt(), status,
                expired ? null : row.getWorkerName(), row.getHeartbeatAt(), row.getLeaseUntil(), row.getLastStartedAt(),
                row.getLastFinishedAt(), row.getLastError(), row.getRunCount(), row.getLastProcessedCount(), row.getUpdatedAt());
    }
}
