import type {
    AtlasResourceSyncResult,
    AtlasAccountSyncResult,
    AtlasOrganizationSyncResult,
    AtlasProjectSyncResult,
    AtlasClusterSyncResult,
} from "./atlas.sync.types";

export type AtlasSyncLevel =
    | "ACCOUNT"
    | "ORGANIZATION"
    | "PROJECT"
    | "CLUSTER";

export type AtlasSyncOutcome =
    | "SUCCESS"
    | "PARTIAL_SUCCESS"
    | "FAILED"
    | "NO_CHANGES";

export type AtlasSyncPayload =
    | AtlasAccountSyncResult
    | AtlasAccountSyncResult[]
    | AtlasOrganizationSyncResult
    | AtlasProjectSyncResult
    | AtlasClusterSyncResult;

export interface AtlasSyncResourceRow
    extends AtlasResourceSyncResult {

    resource: string;
}

export interface AtlasSyncAccountRow
    extends AtlasResourceSyncResult {

    accountId: string;
    accountName: string;
    outcome: AtlasSyncOutcome;
}

export interface AtlasSyncReport {

    title: string;

    level: AtlasSyncLevel;

    outcome: AtlasSyncOutcome;

    rows: AtlasSyncResourceRow[];

    accounts: AtlasSyncAccountRow[];

    totals: AtlasResourceSyncResult;

    durationMs: number;

    completedAt: string;

    failedAccounts: number;

    partialAccounts: number;

    error?: string;
}

export interface AtlasSyncOperation {

    id: string;

    title: string;

    level: AtlasSyncLevel;

    startedAt: number;
}

export type AtlasSyncEvent =
    | {
        type: "START";
        operation: AtlasSyncOperation;
    }
    | {
        type: "COMPLETE";
        operationId: string;
        report: AtlasSyncReport;
    };
