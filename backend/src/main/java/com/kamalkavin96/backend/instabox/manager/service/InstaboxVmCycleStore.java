package com.kamalkavin96.backend.instabox.manager.service;

import com.kamalkavin96.backend.instabox.manager.entity.InstaboxVmCycleEntity;
import com.kamalkavin96.backend.instabox.manager.repository.InstaboxVmCycleRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

import static com.kamalkavin96.backend.instabox.manager.service.CyclePolicy.Phase.*;

@Service @RequiredArgsConstructor
public class InstaboxVmCycleStore {
    private final InstaboxVmCycleRepository repository;
    private final InstaboxMachineRepository machines;

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    @Transactional
    public void reconcileInventory() {
        repository.seedInventory();
        repository.disableRemoved();
    }

    @Transactional
    public void rescheduleEnabled() { repository.rescheduleEnabled(); }

    @Transactional(readOnly = true)
    public List<InstaboxVmCycleEntity> inventory() { return repository.inventory(); }

    @Transactional
    public void setEnabled(List<String> ids, boolean enabled) {
        repository.seedInventory();
        for (String id : ids.stream().distinct().sorted().toList()) {
            if (id == null || !id.matches("m_[a-z2-7]{26}") || machines.findByMachineId(id).isEmpty())
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Selected VM not found");
            var row = lock(id);
            if (row.isEnabled() == enabled) continue;
            row.setEnabled(enabled);
            row.setUpdatedAt(Instant.now());
            if (enabled && row.getPhase() != REVIEW) row.setNextCheckAt(Instant.now());
            if (!enabled) row.setNextCheckAt(null);
        }
    }

    @Transactional
    public void resetReview(String id) {
        if (machines.findByMachineId(id).isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "VM not found");
        var row = lock(id);
        if (row.getPhase() != REVIEW) throw new ResponseStatusException(HttpStatus.CONFLICT, "VM is not awaiting manual review");
        // Never adopt a manually suspended machine after resetting uncertain ownership.
        if (row.getCycleRunStart() != null && (row.getLastCycledRunStart() == null
                || row.getCycleRunStart().isAfter(row.getLastCycledRunStart())))
            row.setLastCycledRunStart(row.getCycleRunStart());
        row.setCycleRunStart(null);
        row.setPhase(IDLE);
        row.setPhaseSince(Instant.now());
        row.setPendingToken(null);
        row.setPendingOperationId(null);
        row.setSuspendOperationId(null);
        row.setLastError(null);
        row.setNextSuspendAt(null);
        row.setNextResumeAt(null);
        row.setMessage("Review cleared. Waiting for a new eligible running session.");
        row.setNextCheckAt(row.isEnabled() ? Instant.now() : null);
        row.setUpdatedAt(Instant.now());
    }

    private InstaboxVmCycleEntity lock(String id) { return repository.lock(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "VM scheduling record not found")); }
}
