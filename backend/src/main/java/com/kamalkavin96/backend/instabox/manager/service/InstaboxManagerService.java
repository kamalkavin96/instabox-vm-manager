package com.kamalkavin96.backend.instabox.manager.service;

import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.manager.dto.InstaboxManagerDtos.*;
import com.kamalkavin96.backend.instabox.manager.entity.InstaboxVmCycleEntity;
import com.kamalkavin96.backend.instabox.services.InstaboxMachineService;
import com.kamalkavin96.backend.jobs.service.ProviderJobStore;
import com.kamalkavin96.backend.jobs.service.ProviderJobDefinition;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.LinkedHashMap;

@Service @RequiredArgsConstructor
public class InstaboxManagerService {
    private final ProviderJobStore jobs;
    private final InstaboxVmCycleStore cycles;
    private final InstaboxMachineService machines;
    private final List<ProviderJobDefinition> processors;

    @Transactional
    public ManagerView get() {
        cycles.reconcileInventory();
        var catalog = jobs.list(InstaboxCycleDefinition.PROVIDER).stream().map(this::catalogEntry).toList();
        var job = catalog.stream().filter(item -> item.job().id().equals(InstaboxCycleDefinition.ID))
                .map(JobCatalogEntry::job).findFirst().orElseThrow();
        Map<String, InstaboxMachineResponse> inventory = new HashMap<>();
        for (var machine : machines.getAllMachines()) inventory.put(machine.getMachineId(), machine);
        var rows = cycles.inventory().stream()
                .filter(row -> inventory.containsKey(row.getMachineId()))
                .map(row -> view(row, inventory.get(row.getMachineId()))).toList();
        return new ManagerView(job, catalog.stream().map(JobCatalogEntry::job).toList(),
                CyclePolicy.Config.from(job.config()), rows, catalog);
    }

    @Transactional
    public void configure(PolicyRequest request) {
        // Legacy clients may still send a whole-minute delay. Preserve the existing name.
        var current = CyclePolicy.Config.from(jobs.get(InstaboxCycleDefinition.ID).config());
        Integer seconds = request.resumeDelaySeconds();
        if (request.resumeDelayMinutes() != null) {
            int converted = request.resumeDelayMinutes() * 60;
            if (seconds != null && seconds != converted)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resume delay units conflict");
            seconds = converted;
        }
        if (seconds == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resume delay is required");
        Map<String, Object> config = Map.of("runMinutes", request.runMinutes(), "resumeDelaySeconds", seconds,
                "displayName", request.displayName() == null ? current.displayName() : request.displayName());
        configureRegistered(InstaboxCycleDefinition.KEY, request.configRevision(), request.enabled(), config);
    }

    @Transactional
    public void configureJob(String jobKey, JobConfigRequest request) {
        configureRegistered(jobKey, request.configRevision(), request.enabled(), request.config());
    }

    private void configureRegistered(String jobKey, long revision, boolean enabled, Map<String, Object> requested) {
        ProviderJobDefinition processor = processor(jobKey);
        if (processor == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Registered Instabox job not found");
        if (!processor.definition().configurable())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Job does not have a registered configuration editor");
        Map<String, Object> normalized;
        try { normalized = processor.validateConfig(requested); }
        catch (IllegalArgumentException invalid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, invalid.getMessage());
        }
        // All mutations acquire job row before provider-specific target rows.
        jobs.configure(processor.id(), revision, enabled, normalized);
        processor.configurationChanged(enabled);
    }

    private ProviderJobDefinition processor(String jobKey) {
        return processors.stream().filter(p -> InstaboxCycleDefinition.PROVIDER.equals(p.provider()) && p.jobKey().equals(jobKey))
                .findFirst().orElse(null);
    }

    private JobCatalogEntry catalogEntry(ProviderJobStore.Snapshot original) {
        ProviderJobDefinition processor = processor(original.jobKey());
        if (processor == null) {
            return new JobCatalogEntry(publicSnapshot(original, Map.of()), original.jobKey(), "Processor is not registered.",
                    false, null, List.of());
        }
        var definition = processor.definition();
        var effective = processor.effectiveConfig(original.config());
        Map<String, Object> publicConfig = new LinkedHashMap<>();
        for (var field : definition.fields()) {
            Object value = effective.get(field.key());
            if (value instanceof String || value instanceof Number || value instanceof Boolean)
                publicConfig.put(field.key(), value);
        }
        String name = publicConfig.get("displayName") instanceof String displayName ? displayName : definition.name();
        return new JobCatalogEntry(publicSnapshot(original, Map.copyOf(publicConfig)), name, definition.description(),
                definition.configurable(), definition.targetPanel(), definition.fields());
    }

    private static ProviderJobStore.Snapshot publicSnapshot(ProviderJobStore.Snapshot s, Map<String, Object> config) {
        return new ProviderJobStore.Snapshot(s.id(), s.provider(), s.jobKey(), s.enabled(), config, s.configRevision(),
                s.nextRunAt(), s.status(), s.workerName(), s.heartbeatAt(), s.leaseUntil(), s.lastStartedAt(),
                s.lastFinishedAt(), s.lastError(), s.runCount(), s.lastProcessedCount(), s.updatedAt());
    }

    @Transactional
    public void setTargets(TargetsRequest request) {
        jobs.wake(InstaboxCycleDefinition.ID);
        cycles.setEnabled(request.machineIds(), request.enabled());
    }

    @Transactional
    public void resetReview(String id) {
        jobs.wake(InstaboxCycleDefinition.ID);
        cycles.resetReview(id);
    }

    private MachineView view(InstaboxVmCycleEntity c, InstaboxMachineResponse m) {
        return new MachineView(c.getMachineId(), m.getName(), m.getOrganizationId(), c.isEnabled(),
                c.getPhase(), c.getState() == null ? m.getState() : c.getState(), c.getDesiredState(), c.getRuntimeReady(),
                c.getVault(), c.getMaxRunMinutes(), c.getAutoSuspendAfterSeconds(), c.getRunStartedAt(), c.getCycleRunStart(),
                c.getLastCycledRunStart(), c.getCooldownUntil(), c.getLastCooldownUntil(), c.getNextCheckAt(),
                c.getNextSuspendAt(), c.getNextResumeAt(), c.getPhaseSince(), c.getLastCheckedAt(), c.getLastSuspendRequestedAt(),
                c.getLastSuspendAcceptedAt(), c.getLastSuspendedAt(), c.getLastResumeRequestedAt(), c.getLastResumeAcceptedAt(),
                c.getLastResumedAt(), c.getProviderRevision(), c.getProviderOperationId(), c.getPendingOperationId(),
                c.getSuspendOperationId(), c.getLastSuspendOperationId(), c.getLastResumeOperationId(),
                c.getMessage(), c.getLastError(), c.getLastFailureMessage(), c.getLastFailureAt(),
                c.getCompletedCycles(), c.getConfirmedSuspensions(), c.getConfirmedResumes(), c.getReadFailures(), c.getUpdatedAt());
    }
}
