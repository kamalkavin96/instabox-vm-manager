import type {
    AtlasDeleteResponse,
} from "../types/atlas.common.types";

import type {
    AtlasDeleteLevel,
    AtlasDeleteImpact,
    AtlasDeleteResultEntry,
} from "../types/atlasDelete.types";

export const ATLAS_DELETE_CONFIRMATION = "DELETE";

export const ATLAS_DELETE_LABELS = {

    ACCOUNT: "Account",

    ORGANIZATION: "Organization",

    PROJECT: "Project",

    CLUSTER: "Cluster",

} as const;

interface SummaryCounts {

    totalOrganizations?: number;

    totalProjects?: number;

    totalClusters?: number;

    totalConnections?: number;
}

export function buildAtlasDeleteImpact(
    level: AtlasDeleteLevel,
    summary: SummaryCounts,
): AtlasDeleteImpact | null {

    const counts: AtlasDeleteImpact = {

        accounts: level === "ACCOUNT" ? 1 : 0,

        organizations:
            level === "ACCOUNT"
                ? summary.totalOrganizations ?? NaN
                : level === "ORGANIZATION"
                    ? 1
                    : 0,

        projects:
            level === "ACCOUNT"
            || level === "ORGANIZATION"
                ? summary.totalProjects ?? NaN
                : level === "PROJECT"
                    ? 1
                    : 0,

        clusters:
            level === "CLUSTER"
                ? 1
                : summary.totalClusters ?? NaN,

        connections:
            summary.totalConnections ?? NaN,

    };

    const valid = Object.values(counts).every(
        value =>
            Number.isSafeInteger(value)
            && value >= 0,
    );

    return valid ? counts : null;
}

export function buildActualDeleteImpact(
    response: AtlasDeleteResponse,
): AtlasDeleteImpact | null {

    const counts: AtlasDeleteImpact = {

        accounts: response.deletedAccounts,

        organizations: response.deletedOrganizations,

        projects: response.deletedProjects,

        clusters: response.deletedClusters,

        connections: response.deletedConnections,

    };

    return Object.values(counts).every(
        value =>
            Number.isSafeInteger(value)
            && value >= 0,
    ) ? counts : null;
}

export function getAtlasDeleteTotal(
    impact: AtlasDeleteImpact,
): number {

    return Object.values(impact).reduce(
        (total, value) => total + value,
        0,
    );
}

export function getAtlasDeleteRows(
    impact: AtlasDeleteImpact,
) {

    return [

        {
            label: "Accounts",
            count: impact.accounts,
        },

        {
            label: "Organizations",
            count: impact.organizations,
        },

        {
            label: "Projects",
            count: impact.projects,
        },

        {
            label: "Clusters",
            count: impact.clusters,
        },

        {
            label: "Saved Connections",
            count: impact.connections,
        },

    ];
}

// ============================================================
// DELETE RESULT EVENT CHANNEL
// ============================================================

type Listener = (
    entry: AtlasDeleteResultEntry,
) => void;

const listeners = new Set<Listener>();

export function subscribeAtlasDeleteResults(
    listener: Listener,
): () => void {

    listeners.add(listener);

    return () => {

        listeners.delete(listener);

    };
}

export async function trackAtlasDeletion(
    level: AtlasDeleteLevel,
    requestId: string,
    queryFulfilled: PromiseLike<{
        data: AtlasDeleteResponse;
    }>,
): Promise<void> {

    try {

        const { data } = await queryFulfilled;

        if (!data.success) {
            return;
        }

        const entry: AtlasDeleteResultEntry = {

            id: requestId,

            level,

            response: data,

        };

        for (const listener of listeners) {

            listener(entry);

        }

    } catch {

        // Existing deletion handlers display errors.
        // Do not publish a successful deletion result.

    }
}
