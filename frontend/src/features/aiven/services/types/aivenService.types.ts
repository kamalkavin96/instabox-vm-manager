export type AivenSupportedServiceType =
    | "pg"
    | "kafka"
    | "opensearch"
    | "valkey";


export interface AivenService {

    id: number;
    localProjectId: number;

    organizationId: string;
    projectId: string;

    serviceName: string;
    serviceType: string;
    serviceVersion: string | null;

    plan: string | null;

    cloudName: string | null;
    cloudDescription: string | null;

    state: string | null;

    nodeCount: number | null;
    nodeCpuCount: number | null;
    nodeMemoryMb: number | null;
    diskSpaceMb: number | null;

    terminationProtection: boolean | null;

    projectVpcId: string | null;

    maintenance: unknown;
    tags: unknown;

    description: string | null;

    enabled: boolean;
    detailsFetched: boolean;

    serviceCreatedAt: string | null;
    serviceUpdatedAt: string | null;

    detailsSyncedAt: string | null;
    syncedAt: string | null;

    createdAt: string;
    updatedAt: string;
}


export interface AivenServiceAccess {

    id: number;

    credentialId: number;
    credentialName: string;
    credentialEnabled: boolean;
    credentialExpiresAt: string | null;

    serviceId: number;

    organizationId: string;
    projectId: string;

    serviceName: string;
    serviceType: string;

    accessible: boolean;

    lastSeenAt: string | null;
    syncedAt: string | null;
}


export interface AivenServiceListArgs {
    serviceType?: string;
}


export interface AivenServiceProjectScope {
    organizationId: string;
    projectId: string;
}


export interface AivenServiceProjectCredentialScope
    extends AivenServiceProjectScope {

    credentialId: number;
}


export interface AivenServiceIdentity
    extends AivenServiceProjectScope {

    serviceName: string;
}


export interface AivenLiveServiceArgs
    extends AivenServiceIdentity {

    credentialId: number;
}


export type AivenMaintenanceDay =
    | "monday"
    | "tuesday"
    | "wednesday"
    | "thursday"
    | "friday"
    | "saturday"
    | "sunday";


export interface AivenServiceMaintenance {
    dow?: AivenMaintenanceDay;
    time?: string;
}


export interface AivenServiceTechnicalEmail {
    email: string;
}


export interface AivenServiceCreateRequest {

    service_name: string;
    service_type: string;

    plan: string;
    cloud?: string;

    disk_space_mb?: number;
    termination_protection?: boolean;

    maintenance?: AivenServiceMaintenance;

    tags?: Record<string, string>;

    tech_emails?: AivenServiceTechnicalEmail[];

    project_vpc_id?: string;
    cmk_id?: string;
}


export interface AivenServiceUpdateRequest {

    cloud?: string;
    plan?: string;

    disk_space_mb?: number;

    termination_protection?: boolean;

    maintenance?: AivenServiceMaintenance;

    tech_emails?: AivenServiceTechnicalEmail[];

    project_vpc_id?: string;
    cmk_id?: string;
}


export interface AivenServiceLocalSettingsRequest {
    description?: string;
    enabled?: boolean;
}


export interface AivenServiceCreateArgs
    extends AivenServiceProjectCredentialScope {

    request: AivenServiceCreateRequest;
}


export interface AivenServiceUpdateArgs
    extends AivenLiveServiceArgs {

    request: AivenServiceUpdateRequest;
}


export interface AivenServiceConfirmationArgs
    extends AivenLiveServiceArgs {

    confirmation: string;
}


export interface AivenServiceLocalSettingsArgs
    extends AivenServiceIdentity {

    request: AivenServiceLocalSettingsRequest;
}


export interface AivenServiceMessageResponse {

    message: string | null;
    errors: unknown[] | null;
}