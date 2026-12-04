export interface Organization {
    id: number;
    organizationId: string;
    organizationName: string;
    machineCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface CreateOrganizationRequest {
    organizationName: string;
    apiKey: string;
}

export interface UpdateOrganizationRequest {
    id: number;
    organizationName: string;
}

export interface SyncOrganizationRequest {
    id: number;
    apiKey: string;
}