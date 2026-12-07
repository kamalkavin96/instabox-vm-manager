export interface OracleInstance {
    id: number;
    tenancyId: string;
    compartmentId: string;
    instanceId: string;
    region: string;
    availabilityDomain: string;
    faultDomain: string | null;
    displayName: string;
    shape: string;
    ocpus: number | null;
    memoryInGBs: number | null;
    processorDescription: string | null;
    lifecycleState: string;
    imageId: string | null;
    publicIp: string | null;
    privateIp: string | null;
    subnetId: string | null;
    vnicId: string | null;
    networkDetailsAvailable: boolean | null;
    vnics: Record<string, unknown>[] | null;
    freeformTags: Record<string, string> | null;
    definedTags: Record<string, Record<string, unknown>> | null;
    instanceCreatedAt: string | null;
    syncedAt: string | null;
}


// ======================================================
// Instance Identifiers
// ======================================================

export interface InstanceIdentifier {
    tenancyId: string;
    instanceId: string;
}

export interface InstanceScope {
    tenancyId: string;
    compartmentId: string;
    region: string;
}


// ======================================================
// Lifecycle Actions
// ======================================================

export type InstanceAction =
    | "START"
    | "STOP"
    | "SOFTSTOP"
    | "RESET"
    | "SOFTRESET";


// ======================================================
// Create Request
// ======================================================

export interface InstanceCreateRequest {
    compartmentId: string;
    region: string;
    displayName: string;
    availabilityDomain: string;
    faultDomain?: string;
    shape: string;
    ocpus?: number;
    memoryInGBs?: number;
    imageId: string;
    subnetId: string;
    assignPublicIp: boolean;
    sshPublicKey: string;
    bootVolumeSizeInGBs?: number;
    freeformTags?: Record<string, string>;
    definedTags?: Record<string, Record<string, unknown>>;
}


// ======================================================
// Update Request
// ======================================================

export interface InstanceUpdateRequest {
    displayName?: string;
    shape?: string;
    ocpus?: number;
    memoryInGBs?: number;
    freeformTags?: Record<string, string>;
    definedTags?: Record<string, Record<string, unknown>>;
}


// ======================================================
// Synchronization Response
// ======================================================

export type InstanceSyncStatus =
    | "SUCCESS"
    | "PARTIAL_SUCCESS"
    | "FAILED";

export interface OracleInstanceSyncFailure {
    compartmentId: string;
    compartmentName: string;
    region: string;
    message: string;
}

export interface OracleInstanceSyncResponse {
    tenancyId: string;
    status: InstanceSyncStatus;
    totalRegions: number;
    totalCompartments: number;
    totalScopes: number;
    successfulScopes: number;
    failedScopes: number;
    synchronizedInstances: number;
    totalLocalInstances: number;
    startedAt: string;
    completedAt: string;
    failures: OracleInstanceSyncFailure[];
}


// ======================================================
// Availability Domain
// ======================================================

export interface OracleAvailabilityDomain {
    id: string;
    name: string;
    compartmentId: string;
}


// ======================================================
// Fault Domain
// ======================================================

export interface OracleFaultDomain {
    id: string;
    name: string;
    availabilityDomain: string;
}


// ======================================================
// Compute Shape
// ======================================================

export interface OracleShape {
    shape: string;
    ocpus: number;
    memoryInGBs: number;
    processorDescription?: string;
    isFlexible?: boolean;

    ocpuOptions?: {
        min: number;
        max: number;
    };

    memoryOptions?: {
        minInGBs: number;
        maxInGBs: number;
    };
}


// ======================================================
// Operating System Image
// ======================================================

export interface OracleImage {
    id: string;
    displayName: string;
    operatingSystem: string;
    operatingSystemVersion: string;
}


// ======================================================
// Virtual Cloud Network
// ======================================================

export interface OracleVcn {
    id: string;
    displayName: string;
    cidrBlock?: string;
    cidrBlocks?: string[];
}


// ======================================================
// Subnet
// ======================================================

export interface OracleSubnet {
    id: string;
    displayName: string;
    vcnId: string;
    cidrBlock: string;
    availabilityDomain?: string;
    prohibitPublicIpOnVnic?: boolean;
}

export interface OracleTenancySyncFailure {
    tenancyId: string;
    accountName: string;
    message: string;
}

export interface OracleGlobalInstanceSyncResponse {

    status:
        | "SUCCESS"
        | "PARTIAL_SUCCESS"
        | "FAILED"
        | "EMPTY";

    totalTenancies: number;

    successfulTenancies: number;

    partialTenancies: number;

    failedTenancies: number;

    synchronizedInstances: number;

    startedAt: string;

    completedAt: string;

    results: OracleInstanceSyncResponse[];

    failures: OracleTenancySyncFailure[];
}