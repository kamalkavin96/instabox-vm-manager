export interface Machine {

    // Identity

    id: number;
    machineId: string;
    name: string | null;

    // State

    state: string | null;
    desiredState: string | null;

    revision?: number;
    operationId?: string;

    // Template

    templateId?: string;
    templateVersion?: string;
    templateDigest?: string;

    // Compute

    vcpus?: number;
    memMiB?: number;

    // Disk

    persistentDiskGiB?: number;
    rootDiskGiB?: number;

    // Storage

    storageSizeGiB?: number;
    storageMountPath?: string;
    storagePersistent?: boolean;
    storageSynced?: boolean;

    // Snapshot

    snapshotSeq?: number;

    // Runtime

    runtimeReady?: boolean;
    processesPreserved?: boolean;

    autoSuspendAfterSeconds?: number;
    maxRunMinutes?: number;

    runStartedAt?: string;
    readyAt?: string;
    cooldownUntil?: string;

    // Security and Organization

    vault?: boolean;
    guestUser?: string;
    organizationId?: string;

    // Plan and Health

    free?: boolean;
    oomKills?: number;

    // Timestamps

    machineCreatedAt?: string;
    machineUpdatedAt?: string;
    syncedAt?: string;

    // Additional Metadata

    metadata?: Record<string, unknown>;
}