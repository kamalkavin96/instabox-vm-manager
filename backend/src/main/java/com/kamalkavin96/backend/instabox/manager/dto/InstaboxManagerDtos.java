package com.kamalkavin96.backend.instabox.manager.dto;

import com.kamalkavin96.backend.instabox.manager.service.CyclePolicy;
import com.kamalkavin96.backend.jobs.service.ProviderJobStore;
import com.kamalkavin96.backend.jobs.service.ProviderJobDefinition;
import java.util.Map;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public final class InstaboxManagerDtos {
    private InstaboxManagerDtos() {}

    public record PolicyRequest(@NotNull Boolean enabled,
                                @NotNull @Min(1) @Max(CyclePolicy.MAX_MINUTES) Integer runMinutes,
                                @Min(1) @Max(CyclePolicy.MAX_MINUTES) Integer resumeDelayMinutes,
                                @Min(1) @Max(CyclePolicy.MAX_SECONDS) Integer resumeDelaySeconds,
                                @Size(max = CyclePolicy.MAX_NAME_LENGTH) String displayName,
                                @NotNull @PositiveOrZero Long configRevision) {}

    public record JobConfigRequest(@NotNull Boolean enabled, @NotNull @PositiveOrZero Long configRevision,
                                   @NotNull @Size(max = 30) Map<@NotBlank String, Object> config) {}

    /** Server-defined configuration and optional custom target panel for each registered job. */
    public record JobCatalogEntry(ProviderJobStore.Snapshot job, String name, String description,
                                  boolean configurable, String targetPanel, List<ProviderJobDefinition.Field> fields) {}

    public record TargetsRequest(@NotNull Boolean enabled,
                                 @NotEmpty @Size(max = 500) List<@NotBlank @Pattern(regexp = "m_[a-z2-7]{26}") String> machineIds) {}

    public record MachineView(String machineId, String name, String organizationId, boolean enabled,
                              CyclePolicy.Phase phase, String state, String desiredState, Boolean runtimeReady,
                              Boolean vault, Integer maxRunMinutes, Integer autoSuspendAfterSeconds,
                              Instant runStartedAt, Instant cycleRunStart, Instant lastCycledRunStart,
                              Instant cooldownUntil, Instant lastCooldownUntil, Instant nextCheckAt,
                              Instant nextSuspendAt, Instant nextResumeAt, Instant phaseSince, Instant lastCheckedAt,
                              Instant lastSuspendRequestedAt, Instant lastSuspendAcceptedAt, Instant lastSuspendedAt,
                              Instant lastResumeRequestedAt, Instant lastResumeAcceptedAt, Instant lastResumedAt,
                              Long providerRevision, String providerOperationId, String pendingOperationId,
                              String suspendOperationId, String lastSuspendOperationId, String lastResumeOperationId,
                              String message, String lastError, String lastFailureMessage, Instant lastFailureAt,
                              long completedCycles, long confirmedSuspensions, long confirmedResumes, int readFailures, Instant updatedAt) {}

    public record ManagerView(ProviderJobStore.Snapshot job, List<ProviderJobStore.Snapshot> jobs,
                              CyclePolicy.Config policy, List<MachineView> machines, List<JobCatalogEntry> catalog) {}
}
