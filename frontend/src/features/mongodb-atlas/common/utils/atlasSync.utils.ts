import type {
    AtlasSyncStatus,
} from "../types/atlas.enums";

import type {
    AtlasResourceSyncResult,
    AtlasAccountSyncResult,
    AtlasOrganizationSyncResult,
    AtlasProjectSyncResult,
} from "../types/atlas.sync.types";


// ==================================================
// EMPTY RESULT
// ==================================================

export function emptyAtlasSyncResult():
    AtlasResourceSyncResult {

    return {

        created: 0,

        updated: 0,

        unavailable: 0,

        failed: 0,

    };
}


// ==================================================
// MERGE RESULTS
// ==================================================

export function mergeAtlasSyncResults(

    ...results: AtlasResourceSyncResult[]

): AtlasResourceSyncResult {

    return results.reduce(

        (total, current) => ({

            created:
                total.created + current.created,

            updated:
                total.updated + current.updated,

            unavailable:
                total.unavailable + current.unavailable,

            failed:
                total.failed + current.failed,

        }),

        emptyAtlasSyncResult(),

    );
}


// ==================================================
// TOTAL SUCCESSFUL
// ==================================================

export function getAtlasSyncSuccessful(

    result: AtlasResourceSyncResult,

): number {

    return result.created
        + result.updated
        + result.unavailable;
}


// ==================================================
// TOTAL PROCESSED
// ==================================================

export function getAtlasSyncTotal(

    result: AtlasResourceSyncResult,

): number {

    return getAtlasSyncSuccessful(result)
        + result.failed;
}


// ==================================================
// DERIVE SYNC STATUS
// ==================================================

export function getAtlasSyncStatus(

    result: AtlasResourceSyncResult,

): AtlasSyncStatus {

    if (result.failed === 0) {

        return "SUCCESS";
    }

    if (getAtlasSyncSuccessful(result) === 0) {

        return "FAILED";
    }

    return "PARTIAL_SUCCESS";
}


// ==================================================
// COMBINE ACCOUNT RESULT
// ==================================================

export function combineAtlasAccountSyncResult(

    result: AtlasAccountSyncResult,

): AtlasResourceSyncResult {

    return mergeAtlasSyncResults(

        result.organizations,

        result.projects,

        result.clusters,

    );
}


// ==================================================
// COMBINE ORGANIZATION RESULT
// ==================================================

export function combineAtlasOrganizationSyncResult(

    result: AtlasOrganizationSyncResult,

): AtlasResourceSyncResult {

    return mergeAtlasSyncResults(

        result.organizations,

        result.projects,

        result.clusters,

    );
}


// ==================================================
// COMBINE PROJECT RESULT
// ==================================================

export function combineAtlasProjectSyncResult(

    result: AtlasProjectSyncResult,

): AtlasResourceSyncResult {

    return mergeAtlasSyncResults(

        result.projects,

        result.clusters,

    );
}