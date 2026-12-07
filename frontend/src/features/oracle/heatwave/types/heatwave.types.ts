export interface OracleHeatWave {
    id: number;
    tenancyId: string;
    compartmentId: string;
    dbSystemId: string;
    region: string;
    displayName: string;
    description: string | null;
    lifecycleState: string;
    lifecycleDetails: string | null;
    shapeName: string;
    mysqlVersion: string;
    availabilityDomain: string | null;
    faultDomain: string | null;
    configurationId: string | null;
    subnetId: string | null;
    hostnameLabel: string | null;
    ipAddress: string | null;
    port: number | null;
    portX: number | null;
    dataStorageSizeInGBs: number | null;
    highlyAvailable: boolean | null;
    heatWaveClusterAttached: boolean | null;
    backupEnabled: boolean | null;
    freeformTags: Record<string, string> | null;
    definedTags: Record<string, unknown> | null;
    dbCreatedAt: string | null;
    dbUpdatedAt: string | null;
    syncedAt: string | null;
}

export interface HeatWaveIdentifier {
    tenancyId: string;
    dbSystemId: string;
}

export interface HeatWaveScope {
    tenancyId: string;
    compartmentId: string;
    region: string;
}

export type HeatWaveAction =
    | "START"
    | "STOP"
    | "RESTART";

export interface HeatWaveCreateRequest {
    compartmentId: string;
    region: string;
    displayName: string;
    description?: string;
    availabilityDomain: string;
    faultDomain?: string;
    shapeName: string;
    configurationId?: string;
    mysqlVersion?: string;
    subnetId: string;
    adminUsername: string;
    adminPassword: string;
    dataStorageSizeInGBs: number;
    hostnameLabel?: string;
    highlyAvailable?: boolean;
    backupEnabled?: boolean;
}

export interface HeatWaveUpdateRequest {
    displayName?: string;
    description?: string;
}

export interface HeatWaveClusterRequest {
    shapeName: string;
    clusterSize: number;
}

export interface HeatWaveCluster {
    shapeName?: string;
    clusterSize?: number;
    lifecycleState?: string;
    lifecycleDetails?: string;
    [key: string]: unknown;
}

export interface HeatWaveSyncFailure {
    tenancyId: string;
    compartmentId: string | null;
    region: string | null;
    message: string;
}

export interface HeatWaveSyncResponse {
    scope: "GLOBAL" | "TENANCY" | "COMPARTMENT";
    status: "SUCCESS" | "PARTIAL_SUCCESS" | "FAILED" | "EMPTY";
    totalTenancies: number;
    totalScopes: number;
    successfulScopes: number;
    failedScopes: number;
    synchronizedDbSystems: number;
    startedAt: string;
    completedAt: string;
    failures: HeatWaveSyncFailure[];
}

export interface HeatWaveOperationResponse {
    operation: string;
    status: string;
    dbSystemId: string | null;
    workRequestId: string | null;
    requestedAt: string;
}