export type CyclePhase = 'IDLE' | 'SUSPEND_INTENT' | 'VERIFY_SUSPEND' | 'WAIT_RESUME' | 'RESUME_INTENT' | 'VERIFY_RESUME' | 'REVIEW';

export interface CyclePolicy {
  runMinutes: number;
  resumeDelaySeconds: number;
  displayName: string;
}

export interface ProviderJob {
  id: string;
  provider: string;
  jobKey: string;
  enabled: boolean;
  config: Record<string, unknown>;
  configRevision: number;
  nextRunAt: string | null;
  status: string;
  workerName: string | null;
  heartbeatAt: string | null;
  leaseUntil: string | null;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  lastError: string | null;
  runCount: number;
  lastProcessedCount: number;
  updatedAt: string;
}

export interface CycleMachine {
  machineId: string;
  name: string | null;
  organizationId: string | null;
  enabled: boolean;
  phase: CyclePhase;
  state: string | null;
  desiredState: string | null;
  runtimeReady: boolean | null;
  vault: boolean | null;
  maxRunMinutes: number | null;
  autoSuspendAfterSeconds: number | null;
  runStartedAt: string | null;
  cycleRunStart: string | null;
  lastCycledRunStart: string | null;
  cooldownUntil: string | null;
  lastCooldownUntil: string | null;
  nextCheckAt: string | null;
  nextSuspendAt: string | null;
  nextResumeAt: string | null;
  phaseSince: string | null;
  lastCheckedAt: string | null;
  lastSuspendRequestedAt: string | null;
  lastSuspendAcceptedAt: string | null;
  lastSuspendedAt: string | null;
  lastResumeRequestedAt: string | null;
  lastResumeAcceptedAt: string | null;
  lastResumedAt: string | null;
  providerRevision: number | null;
  providerOperationId: string | null;
  pendingOperationId: string | null;
  suspendOperationId: string | null;
  lastSuspendOperationId: string | null;
  lastResumeOperationId: string | null;
  message: string | null;
  lastError: string | null;
  lastFailureAt: string | null;
  lastFailureMessage: string | null;
  confirmedSuspensions: number;
  confirmedResumes: number;
  completedCycles: number;
  readFailures: number;
  updatedAt: string;
}

export interface ManagerView {
  job: ProviderJob;
  jobs: ProviderJob[];
  policy: CyclePolicy;
  machines: CycleMachine[];
  catalog: JobCatalogEntry[];
}

export interface PolicyRequest {
  runMinutes: number;
  resumeDelayMinutes?: number;
  resumeDelaySeconds?: number;
  displayName?: string;
  enabled: boolean;
  configRevision: number;
}

export type JobConfigValue = string | number | boolean;
export type JobFieldType = 'TEXT' | 'INTEGER' | 'BOOLEAN' | 'DURATION_MINUTES' | 'DURATION_SECONDS';
export interface JobConfigField {
  key: string;
  label: string;
  description: string;
  type: JobFieldType;
  min: number | null;
  max: number | null;
}
export interface JobCatalogEntry {
  job: ProviderJob;
  name: string;
  description: string;
  configurable: boolean;
  targetPanel: string | null;
  fields: JobConfigField[];
}
export interface JobConfigRequest {
  jobKey: string;
  enabled: boolean;
  configRevision: number;
  config: Record<string, JobConfigValue>;
}
