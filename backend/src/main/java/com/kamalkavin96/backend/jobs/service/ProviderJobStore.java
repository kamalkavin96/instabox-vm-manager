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

    public record Snapshot(String id, String provider, String jobKey, boolean enabled,
                           Map<String, Object> config, long configRevision, Instant nextRunAt,
                           String status, String workerName, Instant heartbeatAt, Instant leaseUntil,
                           Instant lastStartedAt, Instant lastFinishedAt, String lastError,
                           long runCount, int lastProcessedCount, Instant updatedAt) {}

    @Transactional
    public void ensure(ProviderJobDefinition processor) {
        repository.seed(processor.id(), processor.provider(), processor.jobKey());
        var row = locked(processor.id());
        if (row.getConfig().isEmpty()) row.setConfig(Map.copyOf(processor.defaults()));
    }

    @Transactional(readOnly = true)
    public Snapshot get(String id) { return snapshot(repository.findById(id).orElseThrow()); }

    @Transactional(readOnly = true)
    public List<Snapshot> list(String provider) { return repository.findByProviderOrderByJobKey(provider).stream().map(this::snapshot).toList(); }
    
    @Transactional(readOnly = true)
    public List<Snapshot> listAll() {
        return repository.findAll(org.springframework.data.domain.Sort.by("provider", "jobKey"))
                .stream().map(this::snapshot).toList();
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

    private ProviderJobEntity locked(String id) {
        return repository.lock(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
    }

    private Snapshot snapshot(ProviderJobEntity row) {
        var now = Instant.now();
        boolean expired = row.getLeaseUntil() != null && !row.getLeaseUntil().isAfter(now);
        String status = expired ? (row.isEnabled() ? "RECOVERING" : "DISABLED")
                : row.isEnabled() && row.getWorkerOwner() == null ? "AWAITING_WORKER" : row.getStatus();
        return new Snapshot(row.getId(), row.getProvider(), row.getJobKey(), row.isEnabled(),
                Map.copyOf(row.getConfig()), row.getConfigRevision(), row.getNextRunAt(), status,
                expired ? null : row.getWorkerName(), row.getHeartbeatAt(), row.getLeaseUntil(), row.getLastStartedAt(),
                row.getLastFinishedAt(), row.getLastError(), row.getRunCount(), row.getLastProcessedCount(), row.getUpdatedAt());
    }
}
