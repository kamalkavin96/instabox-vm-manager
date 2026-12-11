export interface AivenOrganization {

    id: string;

    organizationId: string;

    organizationName: string | null;

    accountId: string | null;

    tier: string | null;

    createTime: string | null;

    updateTime: string | null;

    syncedAt: string | null;

    createdAt: string;

    updatedAt: string;

}


export interface AivenOrganizationSyncRequest {

    organizationId: string;

    userId?: string;

}


export interface AivenOrganizationSyncResponse {

    scope: string;

    resourceId: string;

    status: "SUCCESS" | "PARTIAL_SUCCESS" | "FAILED";

    message: string;

    resources: {

        accounts: number;

        organizations: number;

        projects: number;

        services: number;

    };

    startedAt: string;

    completedAt: string;

    durationMs: number;

}


export interface AivenOrganizationDeleteResponse {

    operation: string;

    resourceId: string;

    status: string;

    message: string;

    completedAt: string;

}