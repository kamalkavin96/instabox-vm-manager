export interface AivenService {

    id: string;

    organizationId: string;
    projectId: string;

    serviceName: string;
    serviceType: string;
    serviceTypeDescription: string | null;
    serviceVersion: string | null;

    state: string | null;
    plan: string | null;
    cloudName: string | null;
    cloudDescription: string | null;

    planPriceUsd: number | null;

    nodeCount: number | null;
    nodeCpuCount: number | null;
    nodeMemoryMb: number | null;
    diskSpaceMb: number | null;

    host: string | null;
    port: number | null;

    terminationProtection: boolean | null;
    enhancedLogging: boolean | null;

    maintenanceDay: string | null;
    maintenanceTime: string | null;
    maintenanceEnabled: boolean | null;

    createTime: string | null;
    updateTime: string | null;
    firstUseTime: string | null;
    syncedAt: string | null;
    createdAt: string;
    updatedAt: string;
}


export interface AivenServiceIdentity {

    projectId: string;
    serviceName: string;
}


export interface AivenServiceDeleteResponse {

    operation: string;
    resourceId: string;
    status: string;
    message: string;
    completedAt: string;
}


export type AivenServiceDetailsTab =
    | "overview"
    | "connection"
    | "resources"
    | "configuration";