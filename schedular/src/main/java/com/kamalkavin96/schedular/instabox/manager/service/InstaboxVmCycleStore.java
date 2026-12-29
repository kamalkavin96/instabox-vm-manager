package com.kamalkavin96.schedular.instabox.manager.service;

import com.kamalkavin96.schedular.instabox.manager.entity.InstaboxVmCycleEntity;
import com.kamalkavin96.schedular.instabox.manager.repository.InstaboxVmCycleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

import static com.kamalkavin96.schedular.instabox.manager.service.CyclePolicy.Phase.*;

@Service @RequiredArgsConstructor
public class InstaboxVmCycleStore {
    private final InstaboxVmCycleRepository repository;

    @Transactional
    public void reconcileInventory() {
        repository.seedInventory();
        repository.disableRemoved();
    }

    @Transactional(readOnly = true)
    public List<String> due(Instant now) { return repository.due(now, WAIT_RESUME, PageRequest.of(0, 20)).stream().map(InstaboxVmCycleEntity::getMachineId).toList(); }

    @Transactional(readOnly = true)
    public Instant nextDue() { return repository.nextDue(); }

    @Transactional(readOnly = true)
    public InstaboxVmCycleEntity get(String id) { return repository.findById(id).orElseThrow(); }

    /** Preserve optimistic fencing between a live provider read and a concurrent user edit. */
    @Transactional
    public InstaboxVmCycleEntity save(InstaboxVmCycleEntity row) {
        row.setUpdatedAt(Instant.now());
        return repository.saveAndFlush(row);
    }

    @Transactional(readOnly = true)
    public boolean canSubmit(String id, String token) {
        return repository.findById(id).filter(row -> row.isEnabled()
                && Objects.equals(row.getPendingToken(), token)
                && (row.getPhase() == SUSPEND_INTENT || row.getPhase() == RESUME_INTENT)).isPresent();
    }

    @Transactional
    public void cancelUnsent(String id, String token) {
        var row = lock(id);
        if (!Objects.equals(row.getPendingToken(), token)) return;
        if (row.getPhase() == SUSPEND_INTENT) row.setPhase(IDLE);
        else if (row.getPhase() == RESUME_INTENT) row.setPhase(WAIT_RESUME);
        else return;
        row.setPendingToken(null);
        row.setPendingOperationId(null);
        row.setMessage("Request not sent because job configuration changed.");
        row.setPhaseSince(Instant.now());
        row.setNextCheckAt(row.isEnabled() ? Instant.now() : null);
        row.setUpdatedAt(Instant.now());
    }

    @Transactional
    public void accepted(String id, String token, String operationId, Instant at, int firstCheckSeconds) {
        var row = lock(id);
        if (!Objects.equals(row.getPendingToken(), token)) return;
        if (row.getPhase() == SUSPEND_INTENT) {
            row.setPhase(VERIFY_SUSPEND);
            row.setLastSuspendAcceptedAt(at);
            row.setLastSuspendOperationId(operationId);
        } else if (row.getPhase() == RESUME_INTENT) {
            row.setPhase(VERIFY_RESUME);
            row.setLastResumeAcceptedAt(at);
            row.setLastResumeOperationId(operationId);
        } else return;
        row.setPendingOperationId(operationId);
        row.setPhaseSince(at);
        row.setMessage("Provider accepted the request; waiting for live confirmation.");
        row.setNextCheckAt(row.isEnabled() ? at.plusSeconds(Math.max(1, Math.min(15, firstCheckSeconds))) : null);
        row.setLastError(null);
        row.setUpdatedAt(at);
    }

    @Transactional
    public void uncertain(String id, String token, String message) {
        var row = lock(id);
        if (!Objects.equals(row.getPendingToken(), token)) return;
        if (row.getPhase() != SUSPEND_INTENT && row.getPhase() != RESUME_INTENT) return;
        row.setPhase(REVIEW);
        row.setPhaseSince(Instant.now());
        row.setLastError(message);
        row.setLastFailureMessage(message);
        row.setLastFailureAt(Instant.now());
        row.setMessage("Request was not confirmed. Inspect provider state before resetting review.");
        row.setNextCheckAt(null);
        row.setUpdatedAt(Instant.now());
    }

    private InstaboxVmCycleEntity lock(String id) { return repository.lock(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "VM scheduling record not found")); }
}
