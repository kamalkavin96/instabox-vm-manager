import type {
    AtlasAccountStatus,
    AtlasSyncStatus,
} from "./atlas.enums";

import type {
    AtlasUUID,
    AtlasTimestamp,
} from "./atlas.common.types";


// ==================================================
// RESOURCE SYNC RESULT
// ==================================================

export interface AtlasResourceSyncResult {

    created: number;

    updated: number;

    unavailable: number;

    failed: number;
}


// ==================================================
// CLUSTER SYNC RESULT
// ==================================================

export type AtlasClusterSyncResult =
    AtlasResourceSyncResult;


// ==================================================
// PROJECT SYNC RESULT
// ==================================================

export interface AtlasProjectSyncResult {

    projects: AtlasResourceSyncResult;

    clusters: AtlasResourceSyncResult;
}


// ==================================================
// ORGANIZATION SYNC RESULT
// ==================================================

export interface AtlasOrganizationSyncResult {

    organizations: AtlasResourceSyncResult;

    projects: AtlasResourceSyncResult;

    clusters: AtlasResourceSyncResult;
}


// ==================================================
// ACCOUNT SYNC RESULT
// ==================================================

export interface AtlasAccountSyncResult {

    accountId: AtlasUUID;

    accountName: string;

    accountStatus: AtlasAccountStatus;

    syncStatus: AtlasSyncStatus;

    organizations: AtlasResourceSyncResult;

    projects: AtlasResourceSyncResult;

    clusters: AtlasResourceSyncResult;

    error: string | null;

    startedAt: AtlasTimestamp;

    completedAt: AtlasTimestamp;

    durationMs: number;
}