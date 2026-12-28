package com.kamalkavin96.backend.instabox.manager.service;

import com.kamalkavin96.backend.instabox.client.InstaboxLifecycleApiClient;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.manager.entity.InstaboxVmCycleEntity;
import com.kamalkavin96.backend.instabox.services.InstaboxLifecycleService;
import com.kamalkavin96.backend.instabox.services.InstaboxMachineService;
import com.kamalkavin96.backend.jobs.service.ProviderJobProcessor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static com.kamalkavin96.backend.instabox.manager.service.CyclePolicy.Phase.*;

@Component @RequiredArgsConstructor @Slf4j
public class InstaboxCycleProcessor implements ProviderJobProcessor {
    public static final String PROVIDER = "instabox";
    public static final String KEY = "auto-cycle";
    public static final String ID = PROVIDER + ":" + KEY;
    private final InstaboxVmCycleStore store;
    private final InstaboxMachineService machines;
    private final InstaboxLifecycleService lifecycle;
    private final InstaboxLifecycleApiClient client;

    @Override public String provider() { return PROVIDER; }
    @Override public String jobKey() { return KEY; }
    @Override public Map<String, Object> defaults() {
        return new CyclePolicy.Config(CyclePolicy.DEFAULT_RUN_MINUTES, CyclePolicy.DEFAULT_PAUSE_SECONDS).map();
    }

    @Override public Definition definition() {
        return new Definition(CyclePolicy.DEFAULT_NAME, "Suspend running, opted-in VMs and resume after the configured delay.",
                true, "instabox-vm-cycle", List.of(
                new Field("displayName", "Job name", "Display label only; the registered job ID is unchanged.", FieldType.TEXT, 1, CyclePolicy.MAX_NAME_LENGTH),
                new Field("runMinutes", "Suspend after VM run starts", "Uses the provider's actual run start time.", FieldType.DURATION_MINUTES, 1, CyclePolicy.MAX_MINUTES),
                new Field("resumeDelaySeconds", "Resume after suspension", "Measured from confirmed suspension. Provider cooldown takes precedence.", FieldType.DURATION_SECONDS, 1, CyclePolicy.MAX_SECONDS)));
    }

    @Override public Map<String, Object> effectiveConfig(Map<String, Object> stored) {
        return CyclePolicy.Config.from(stored).map();
    }

    @Override public Map<String, Object> validateConfig(Map<String, Object> requested) {
        if (!requested.keySet().equals(Set.of("displayName", "runMinutes", "resumeDelaySeconds")))
            throw new IllegalArgumentException("Job name, run duration and resume delay are required");
        return CyclePolicy.Config.from(requested).map();
    }

    @Override public void configurationChanged(boolean enabled) {
        if (enabled) store.rescheduleEnabled();
    }

    @Override public Result run(Context context) {
        var config = CyclePolicy.Config.from(context.config());
        if (!context.active()) return new Result(Instant.now().plusSeconds(30), 0);
        store.reconcileInventory();
        int processed = 0;
        for (String id : store.due(Instant.now())) {
            if (!context.active()) break;
            try {
                boolean yieldForResume = lifecycle.withMachineLifecycle(id, () -> process(id, config, context));
                processed++;
                if (yieldForResume) break; // return to the scheduler before an imminent verification/resume
                continue;
            } catch (OptimisticLockingFailureException changed) {
                // A concurrent target edit wins. Do not execute a stale state transition.
                log.debug("Cycle state changed concurrently: {}", id);
            } catch (RuntimeException failure) {
                try { if (context.active()) readFailure(id, failure); }
                catch (RuntimeException ignored) { log.warn("Cannot save VM cycle read failure: {}", id); }
            }
            processed++;
        }
        Instant next = store.nextDue();
        // Periodically discover inventory changes. No provider request for a VM until its next check is due.
        Instant limit = Instant.now().plusSeconds(300);
        if (next == null || next.isAfter(limit)) next = limit;
        return new Result(next, processed);
    }

    private boolean process(String id, CyclePolicy.Config config, Context context) {
        var row = store.get(id);
        var now = Instant.now();
        if (!row.isEnabled() || row.getPhase() == REVIEW ||
                (row.getNextCheckAt() != null && row.getNextCheckAt().isAfter(now))) return false;

        // A crash after persisting intent but before acknowledgement is never retried blindly.
        if (row.getPhase() == SUSPEND_INTENT || row.getPhase() == RESUME_INTENT) {
            review(row, "Previous lifecycle intent has no durable acknowledgement; inspect VM before reset.", now);
            store.save(row);
            return false;
        }

        var live = machines.refreshMachineDetails(id);
        Machine remote = live.remote();
        now = Instant.now();
        observe(row, remote, now);
        var decision = CyclePolicy.decide(config, tracking(row), observation(remote), now);
        row.setMessage(decision.message());
        row.setNextCheckAt(decision.nextCheckAt());
        row.setNextSuspendAt(decision.suspendAt());
        row.setNextResumeAt(decision.resumeAt());

        switch (decision.step()) {
            case WAIT -> store.save(row);
            case REVIEW -> {
                review(row, decision.message(), now);
                store.save(row);
                log.warn("Instabox VM auto-cycle requires review: {} phase={}", id, row.getPhase());
            }
            case CONFIRM_SUSPEND -> {
                row.setPhase(WAIT_RESUME);
                row.setPhaseSince(now);
                row.setLastSuspendedAt(now);
                row.setConfirmedSuspensions(row.getConfirmedSuspensions() + 1);
                row.setSuspendOperationId(row.getPendingOperationId() != null ? row.getPendingOperationId() : bounded(remote.operationId(), 128));
                if (row.getSuspendOperationId() != null) row.setLastSuspendOperationId(row.getSuspendOperationId());
                row.setPendingToken(null);
                row.setPendingOperationId(null);
                store.save(row);
                log.info("Automatic suspend confirmed: {}", id);
            }
            case CONFIRM_RESUME -> {
                row.setLastResumedAt(now);
                row.setConfirmedResumes(row.getConfirmedResumes() + 1);
                if (row.getPendingOperationId() == null && remote.operationId() != null)
                    row.setLastResumeOperationId(bounded(remote.operationId(), 128));
                row.setCompletedCycles(row.getCompletedCycles() + 1);
                completed(row, now);
                store.save(row);
                log.info("Automatic resume confirmed: {}", id);
            }
            case EXTERNAL_RESUME -> {
                completed(row, now);
                store.save(row);
            }
            case SUSPEND, RESUME -> submit(row, live, decision.step() == CyclePolicy.Step.SUSPEND, now, context, config);
        }
        return (decision.step() == CyclePolicy.Step.SUSPEND && config.resumeDelaySeconds() <= 5)
                || (decision.step() == CyclePolicy.Step.CONFIRM_SUSPEND && decision.resumeAt() != null
                    && !decision.resumeAt().isAfter(Instant.now().plusSeconds(5)));
    }

    private void submit(InstaboxVmCycleEntity row, InstaboxMachineService.LiveMachine live, boolean suspend,
                        Instant now, Context context, CyclePolicy.Config config) {
        if (!context.active()) return;
        // Resolve credentials before recording intent; never expose/store the key in job data.
        var organization = machines.findOrginizationById(live.machine().getOrganizationId());
        String key = organization.getApiKey();
        if (key == null || key.isBlank()) throw new IllegalStateException("Organization API key unavailable");
        String id = row.getMachineId();
        String token = UUID.randomUUID().toString();
        row.setPendingToken(token);
        row.setPendingOperationId(null);
        row.setPhase(suspend ? SUSPEND_INTENT : RESUME_INTENT);
        row.setPhaseSince(now);
        row.setNextCheckAt(now.plusSeconds(15));
        if (suspend) {
            row.setCycleRunStart(row.getRunStartedAt());
            row.setSuspendOperationId(null);
            row.setLastSuspendRequestedAt(now);
        } else row.setLastResumeRequestedAt(now);
        row.setMessage(suspend ? "Suspend intent recorded." : "Resume intent recorded.");
        store.save(row); // COMMITTED before remote request; never replay a recorded ambiguous intent.

        if (!context.active() || !store.canSubmit(id, token)) {
            store.cancelUnsent(id, token);
            return;
        }

        JsonNode response;
        try {
            response = suspend ? client.suspendMachine(id, key, token)
                    : client.resumeMachine(id, key, token, Boolean.TRUE.equals(live.remote().vault()));
        } catch (RuntimeException failure) {
            store.uncertain(id, token, safeFailure(failure));
            log.warn("Automatic {} request requires review: {}", suspend ? "suspend" : "resume", id);
            return;
        }

        // If the DB write fails here, the durable intent remains and recovery goes to REVIEW.
        store.accepted(id, token, operationId(response), Instant.now(),
                suspend ? CyclePolicy.firstSuspendVerificationSeconds(config) : 15);
        log.info("Automatic {} accepted: {}", suspend ? "suspend" : "resume", id);
    }

    private void readFailure(String id, RuntimeException failure) {
        var row = store.get(id);
        if (!row.isEnabled() || row.getPhase() == REVIEW) return;
        Instant now = Instant.now();
        if (row.getPhase() == SUSPEND_INTENT || row.getPhase() == RESUME_INTENT
                || ((row.getPhase() == VERIFY_SUSPEND || row.getPhase() == VERIFY_RESUME)
                && CyclePolicy.verificationExpired(tracking(row), now))) {
            review(row, "Lifecycle result not confirmed; no automatic mutation retry. " + safeFailure(failure), now);
        } else {
            int count = Math.min(8, row.getReadFailures() + 1);
            row.setReadFailures(count);
            row.setLastError(safeFailure(failure));
            row.setLastFailureMessage(safeFailure(failure));
            row.setLastFailureAt(now);
            row.setMessage("Provider state check unavailable; backing off.");
            row.setNextCheckAt(now.plusSeconds(Math.max(Math.min(300, 15L << count), retryAfter(failure))));
        }
        store.save(row);
    }

    private static void observe(InstaboxVmCycleEntity row, Machine m, Instant now) {
        row.setState(bounded(m.state(), 64));
        row.setDesiredState(bounded(m.desiredState(), 64));
        row.setProviderRevision(m.revision());
        row.setProviderOperationId(bounded(m.operationId(), 128));
        row.setRuntimeReady(m.runtime() == null ? null : m.runtime().ready());
        row.setVault(m.vault());
        row.setMaxRunMinutes(m.maxRunMinutes());
        row.setAutoSuspendAfterSeconds(m.autoSuspendAfterSeconds());
        row.setRunStartedAt(instant(m.runStartedAt()));
        row.setCooldownUntil(instant(m.cooldownUntil()));
        if (m.cooldownUntil() != null) row.setLastCooldownUntil(instant(m.cooldownUntil()));
        row.setLastCheckedAt(now);
        row.setLastError(null);
        row.setReadFailures(0);
    }

    private static CyclePolicy.Live observation(Machine m) {
        return new CyclePolicy.Live(m.state(), m.desiredState(), instant(m.runStartedAt()),
                instant(m.cooldownUntil()), m.runtime() == null ? null : m.runtime().ready(),
                m.vault(), m.operationId());
    }

    private static CyclePolicy.Tracking tracking(InstaboxVmCycleEntity row) {
        return new CyclePolicy.Tracking(row.getPhase(), row.getPhaseSince(), row.getCycleRunStart(),
                row.getLastCycledRunStart(), row.getLastSuspendedAt(), row.getPendingOperationId(), row.getSuspendOperationId());
    }

    private static void completed(InstaboxVmCycleEntity row, Instant now) {
        if (row.getCycleRunStart() != null && (row.getLastCycledRunStart() == null
                || row.getCycleRunStart().isAfter(row.getLastCycledRunStart()))) row.setLastCycledRunStart(row.getCycleRunStart());
        row.setCycleRunStart(null);
        row.setPhase(IDLE);
        row.setPhaseSince(now);
        row.setPendingToken(null);
        row.setPendingOperationId(null);
        row.setSuspendOperationId(null);
        row.setNextSuspendAt(null);
        row.setNextResumeAt(null);
        row.setNextCheckAt(now.plusSeconds(1));
    }

    private static void review(InstaboxVmCycleEntity row, String message, Instant now) {
        row.setPhase(REVIEW);
        row.setPhaseSince(now);
        row.setLastError(bounded(message, 240));
        row.setLastFailureMessage(bounded(message, 240));
        row.setLastFailureAt(now);
        row.setMessage(bounded(message, 240));
        row.setNextCheckAt(null);
        row.setNextSuspendAt(null);
        row.setNextResumeAt(null);
    }
    private static Instant instant(OffsetDateTime value) { return value == null ? null : value.toInstant(); }
    private static String bounded(String value, int length) { return value == null ? null : value.substring(0, Math.min(value.length(), length)); }
    private static String operationId(JsonNode response) {
        if (response == null) return null;
        var node = response.path("operationId");
        return node.isTextual() ? bounded(node.asString(), 128) : null;
    }
    private static long retryAfter(RuntimeException failure) {
        if (failure instanceof RestClientResponseException provider && provider.getResponseHeaders() != null) {
            String retry = provider.getResponseHeaders().getFirst("Retry-After");
            if (retry != null) {
                try { return Math.max(0, Math.min(604800, Long.parseLong(retry))); }
                catch (NumberFormatException ignored) {
                    try {
                        long seconds = java.time.Duration.between(Instant.now(),
                                java.time.ZonedDateTime.parse(retry, java.time.format.DateTimeFormatter.RFC_1123_DATE_TIME).toInstant()).getSeconds();
                        return Math.max(0, Math.min(604800, seconds));
                    } catch (java.time.DateTimeException invalid) { /* bounded default backoff */ }
                }
            }
        }
        return 0;
    }

    private static String safeFailure(RuntimeException failure) {
        if (failure instanceof RestClientResponseException provider) return "Provider HTTP " + provider.getStatusCode().value();
        if (failure instanceof ResponseStatusException status) return "Request HTTP " + status.getStatusCode().value();
        return "Request failed (" + failure.getClass().getSimpleName() + ")";
    }
}
