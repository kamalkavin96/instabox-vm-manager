export type OracleStorageType =
    | "BLOCK_VOLUME"
    | "BOOT_VOLUME"
    | "BLOCK_VOLUME_BACKUP"
    | "BOOT_VOLUME_BACKUP"
    | "VOLUME_GROUP"
    | "VOLUME_GROUP_BACKUP"
    | "BLOCK_VOLUME_REPLICA"
    | "BOOT_VOLUME_REPLICA"
    | "VOLUME_GROUP_REPLICA"
    | "BACKUP_POLICY";

export interface OracleStorage {
    id: number;
    tenancyId: string;
    compartmentId: string | null;
    resourceId: string;
    resourceType: OracleStorageType;
    region: string;
    availabilityDomain: string | null;
    displayName: string;
    lifecycleState: string | null;
    sizeInGBs: number | null;
    vpusPerGB: number | null;
    sourceResourceId: string | null;
    volumeGroupId: string | null;
    kmsKeyId: string | null;
    freeformTags: Record<string, string> | null;
    definedTags: Record<string, unknown> | null;
    resourceDetails: Record<string, unknown> | null;
    resourceCreatedAt: string | null;
    syncedAt: string | null;
}

export interface StorageIdentifier {
    tenancyId: string;
    resourceId: string;
}

export interface StorageScope {
    tenancyId: string;
    compartmentId: string;
    region: string;
}

export interface StorageCreateRequest {
    compartmentId: string;
    region: string;
    availabilityDomain: string;
    displayName: string;
    sizeInGBs: number;
    vpusPerGB?: number;
    kmsKeyId?: string;
    freeformTags?: Record<string, string>;
}

export interface StorageUpdateRequest {
    displayName?: string;
    sizeInGBs?: number;
    vpusPerGB?: number;
    freeformTags?: Record<string, string>;
}

export interface StorageRestoreRequest {
    compartmentId: string;
    availabilityDomain: string;
    displayName: string;
    sizeInGBs?: number;
    vpusPerGB?: number;
}

export interface StorageBackupRequest {
    displayName: string;
    backupType: "FULL" | "INCREMENTAL";
}

export interface StorageAttachRequest {
    instanceId: string;
    displayName?: string;
    readOnly?: boolean;
    shareable?: boolean;
}

export interface StorageAttachment {
    id: string;
    instanceId: string;
    volumeId: string;
    displayName?: string;
    lifecycleState: string;
    readOnly?: boolean;
    shareable?: boolean;
    device?: string;
}

export interface StorageSyncResponse {
    status: "SUCCESS" | "PARTIAL_SUCCESS" | "FAILED" | "EMPTY";
    totalTenancies: number;
    successfulScopes: number;
    failedScopes: number;
    synchronizedResources: number;
    startedAt: string;
    completedAt: string;
    failures: {
        tenancyId: string;
        compartmentId: string | null;
        region: string | null;
        resourceType: string;
        message: string;
    }[];
}