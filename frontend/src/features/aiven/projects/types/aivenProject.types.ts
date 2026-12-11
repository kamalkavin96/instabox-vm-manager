export interface AivenProject {

    id: string;

    projectId: string;
    organizationId: string;
    organizationName: string | null;

    accountId: string | null;
    billingGroupId: string | null;
    parentId: string | null;
    basePort: number | null;

    tags: unknown;
    techEmails: unknown;
    endOfLifeExtension: unknown;

    syncedAt: string | null;
    createdAt: string;
    updatedAt: string;
}


export interface AivenProjectSyncRequest {

    projectId: string;
    userId?: string;
}


export interface AivenProjectSyncResponse {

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


export interface AivenProjectDeleteResponse {

    operation: string;
    resourceId: string;
    status: string;
    message: string;
    completedAt: string;
}


export type AivenProjectDetailsTab =
    | "overview"
    | "services"
    | "tags"
    | "contacts";