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

export interface UpdateOrganizationNameRequest {
    organizationId: string;
    organizationName: string;
}

export interface SyncOrganizationRequest {
    id: number;
    apiKey: string;
}