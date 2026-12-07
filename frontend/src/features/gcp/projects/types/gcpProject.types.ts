export interface GcpProject {

    id: number;

    accountId: number;

    projectNumber: string;

    projectId: string;

    resourceName: string;

    displayName: string | null;

    parent: string | null;

    parentType: string | null;

    parentId: string | null;

    state: string | null;

    etag: string | null;

    labels: Record<string, string>;

    projectCreatedAt: string | null;

    projectUpdatedAt: string | null;

    projectDeletedAt: string | null;

    syncedAt: string | null;
}

export interface GcpProjectArgs {

    accountId: number;

    projectNumber: string;
}

export interface GcpProjectCreateRequest {

    projectId: string;

    displayName: string;

    parent?: string;

    labels?: Record<string, string>;
}

export interface GcpProjectUpdateRequest {

    displayName?: string;

    labels?: Record<string, string>;

    etag?: string;
}

export interface GcpOperation {

    name: string;

    done?: boolean;

    metadata?: Record<string, unknown>;

    response?: Record<string, unknown>;

    error?: {

        code: number;

        message: string;

        details?: unknown[];
    };
}

export interface GcpProjectSyncResponse {

    status:
        | "SUCCESS"
        | "FAILED"
        | "PARTIAL_SUCCESS"
        | "EMPTY";

    synchronizedProjects: number;

    totalAccounts?: number;

    successfulAccounts?: number;

    failedAccounts?: number;

    failures?: {

        accountId: number;

        accountName: string;

        message: string;

    }[];
}