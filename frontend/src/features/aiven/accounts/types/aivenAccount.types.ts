export interface AivenAccount {
    id: string;
    userId: string;
    realName: string | null;
    email: string | null;
    state: string | null;
    tenant: string | null;
    country: string | null;
    department: string | null;
    jobTitle: string | null;
    tokenConfigured: boolean;
    createTime: string | null;
    createdAt: string;
    updatedAt: string;
}


export interface AivenAddAccountRequest {
    apiToken: string;
}


export interface AivenResourceCount {
    accounts: number;
    organizations: number;
    projects: number;
    services: number;
}


export type AivenSyncStatus =
    | "SUCCESS"
    | "PARTIAL_SUCCESS"
    | "FAILED";


export interface AivenBulkSyncResponse {
    scope: string;
    status: AivenSyncStatus;
    totalAccounts: number;
    successfulAccounts: number;
    failedAccounts: number;
    resources: AivenResourceCount;
    results: AivenAccountSyncResult[];
    startedAt: string;
    completedAt: string;
    durationMs: number;
}


export interface AivenAccountSyncResult {
    scope: string;
    resourceId: string;
    status: AivenSyncStatus;
    message: string;
    resources: AivenResourceCount;
    startedAt: string;
    completedAt: string;
    durationMs: number;
}

export interface AivenUpdateTokenRequest {
    apiToken: string;
}


export interface AivenOperationResponse {
    operation: string;
    resourceId: string;
    status: string;
    message: string;
    completedAt: string;
}


export type AivenAccountDetailsTab =
    | "overview"
    | "organizations"
    | "projects"
    | "services";



export interface AivenAccountOrganization {

    organizationId: string;

    organizationName: string | null;

    accountId: string | null;

    tier: string | null;

    createTime: string | null;

    updateTime: string | null;

    syncedAt: string | null;

}