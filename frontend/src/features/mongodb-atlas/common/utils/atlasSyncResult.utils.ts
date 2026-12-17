import type {
    AtlasResourceSyncResult,
    AtlasAccountSyncResult,
    AtlasOrganizationSyncResult,
    AtlasProjectSyncResult,
    AtlasClusterSyncResult,
} from "../types/atlas.sync.types";

import type {
    AtlasSyncLevel,
    AtlasSyncPayload,
    AtlasSyncOutcome,
    AtlasSyncReport,
    AtlasSyncResourceRow,
    AtlasSyncOperation,
    AtlasSyncEvent,
} from "../types/atlasSyncResult.types";

export function emptySyncCounts(): AtlasResourceSyncResult {

    return {
        created: 0,
        updated: 0,
        unavailable: 0,
        failed: 0,
    };
}

export function mergeSyncCounts(
    ...results: AtlasResourceSyncResult[]
): AtlasResourceSyncResult {

    return results.reduce(
        (total, result) => ({

            created: total.created + result.created,

            updated: total.updated + result.updated,

            unavailable:
                total.unavailable + result.unavailable,

            failed: total.failed + result.failed,

        }),
        emptySyncCounts(),
    );
}

export function getSyncOutcome(
    counts: AtlasResourceSyncResult,
    failedAccounts = 0,
    partialAccounts = 0,
    successfulAccounts = 0,
): AtlasSyncOutcome {

    const successfulResources =
        counts.created + counts.updated;

    const hasProblems =
        counts.failed > 0
        || counts.unavailable > 0
        || failedAccounts > 0
        || partialAccounts > 0;

    if (hasProblems) {

        if (
            successfulResources > 0
            || successfulAccounts > 0
            || partialAccounts > 0
            || counts.unavailable > 0
        ) {
            return "PARTIAL_SUCCESS";
        }

        return "FAILED";
    }

    if (successfulResources === 0) {
        return "NO_CHANGES";
    }

    return "SUCCESS";
}

function accountOutcome(
    account: AtlasAccountSyncResult,
): AtlasSyncOutcome {

    if (account.syncStatus === "FAILED") {
        return "FAILED";
    }

    if (account.syncStatus === "PARTIAL_SUCCESS") {
        return "PARTIAL_SUCCESS";
    }

    if (account.error) {
        return "FAILED";
    }

    return getSyncOutcome(
        mergeSyncCounts(
            account.organizations,
            account.projects,
            account.clusters,
        ),
    );
}

export function buildAtlasSyncReport(
    operation: AtlasSyncOperation,
    payload: AtlasSyncPayload,
): AtlasSyncReport {

    const rows: AtlasSyncResourceRow[] = [];

    const accounts: AtlasSyncReport["accounts"] = [];

    let failedAccounts = 0;

    let partialAccounts = 0;

    let successfulAccounts = 0;

    const addRow = (
        resource: string,
        counts: AtlasResourceSyncResult,
    ) => {

        rows.push({
            resource,
            ...counts,
        });

    };

    switch (operation.level) {

        case "ACCOUNT": {

            const results = Array.isArray(payload)
                ? payload
                : [payload as AtlasAccountSyncResult];

            const organizations = [];

            const projects = [];

            const clusters = [];

            for (const account of results) {

                organizations.push(account.organizations);

                projects.push(account.projects);

                clusters.push(account.clusters);

                const outcome = accountOutcome(account);

                if (outcome === "FAILED") {
                    failedAccounts++;
                } else if (outcome === "PARTIAL_SUCCESS") {
                    partialAccounts++;
                } else {
                    successfulAccounts++;
                }

                accounts.push({

                    accountId: account.accountId,

                    accountName: account.accountName,

                    outcome,

                    ...mergeSyncCounts(
                        account.organizations,
                        account.projects,
                        account.clusters,
                    ),

                });
            }

            addRow(
                "Organizations",
                mergeSyncCounts(...organizations),
            );

            addRow(
                "Projects",
                mergeSyncCounts(...projects),
            );

            addRow(
                "Clusters",
                mergeSyncCounts(...clusters),
            );

            break;
        }

        case "ORGANIZATION": {

            const result =
                payload as AtlasOrganizationSyncResult;

            addRow("Organizations", result.organizations);

            addRow("Projects", result.projects);

            addRow("Clusters", result.clusters);

            break;
        }

        case "PROJECT": {

            const result =
                payload as AtlasProjectSyncResult;

            addRow("Projects", result.projects);

            addRow("Clusters", result.clusters);

            break;
        }

        case "CLUSTER": {

            const result =
                payload as AtlasClusterSyncResult;

            addRow("Clusters", result);

            break;
        }
    }

    const totals = mergeSyncCounts(...rows);

    let outcome = getSyncOutcome(
        totals,
        failedAccounts,
        partialAccounts,
        successfulAccounts,
    );

    // Preserve an authoritative account-level failure.
    if (
        operation.level === "ACCOUNT"
        && accounts.length > 0
        && failedAccounts === accounts.length
    ) {
        outcome = "FAILED";
    }

    return {

        title: operation.title,

        level: operation.level,

        outcome,

        rows,

        accounts,

        totals,

        failedAccounts,

        partialAccounts,

        durationMs: Math.max(
            0,
            Date.now() - operation.startedAt,
        ),

        completedAt: new Date().toISOString(),

    };
}

export function buildFailedSyncReport(
    operation: AtlasSyncOperation,
): AtlasSyncReport {

    return {

        title: operation.title,

        level: operation.level,

        outcome: "FAILED",

        rows: [],

        accounts: [],

        totals: emptySyncCounts(),

        failedAccounts: 0,

        partialAccounts: 0,

        durationMs: Math.max(
            0,
            Date.now() - operation.startedAt,
        ),

        completedAt: new Date().toISOString(),

        error:
            "Unable to complete synchronization. Refresh the resources and verify the account configuration.",

    };
}

// ============================================================
// LOCAL EVENT CHANNEL
// ============================================================

type Listener = (event: AtlasSyncEvent) => void;

const listeners = new Set<Listener>();

export function subscribeAtlasSyncEvents(
    listener: Listener,
): () => void {

    listeners.add(listener);

    return () => {

        listeners.delete(listener);

    };
}

function publish(event: AtlasSyncEvent) {

    for (const listener of listeners) {

        listener(event);

    }
}

// ============================================================
// RTK QUERY LIFECYCLE INTEGRATION
// ============================================================

export async function trackAtlasSynchronization(
    level: AtlasSyncLevel,
    title: string,
    requestId: string,
    queryFulfilled: PromiseLike<{
        data: AtlasSyncPayload;
    }>,
): Promise<void> {

    const operation: AtlasSyncOperation = {

        id: requestId,

        level,

        title,

        startedAt: Date.now(),

    };

    publish({
        type: "START",
        operation,
    });

    let report: AtlasSyncReport;

    try {

        const { data } = await queryFulfilled;

        report = buildAtlasSyncReport(
            operation,
            data,
        );

    } catch {

        report = buildFailedSyncReport(operation);

    }

    publish({

        type: "COMPLETE",

        operationId: operation.id,

        report,

    });
}
