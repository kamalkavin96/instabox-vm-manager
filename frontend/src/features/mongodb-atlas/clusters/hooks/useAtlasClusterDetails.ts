import { useRef, useState } from "react";

import { useNavigate } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { toast } from "sonner";

import {
    useGetAtlasClusterQuery,
    useGetAtlasClusterSummaryQuery,
    useSyncAtlasClusterMutation,
    useDeleteAtlasClusterMutation,
} from "../api/atlasClusterApi";

import {
    useGetAtlasAccountQuery,
} from "../../accounts/api/atlasAccountApi";

import {
    useGetAtlasOrganizationQuery,
} from "../../organizations/api/atlasOrganizationApi";

import {
    useGetAtlasProjectQuery,
} from "../../projects/api/atlasProjectApi";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

type ClusterOperation = "SYNC" | "DELETE";

export function useAtlasClusterDetails(
    clusterId: string,
) {

    const navigate = useNavigate();

    const operationRef =
        useRef<ClusterOperation | null>(null);

    const [operation, setOperation] =
        useState<ClusterOperation | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);

    // ========================================================
    // QUERIES
    // ========================================================

    const queryOptions = {
        refetchOnFocus: true,
        refetchOnReconnect: true,
    };

    const clusterQuery = useGetAtlasClusterQuery(
        clusterId,
        queryOptions,
    );

    const cluster = clusterQuery.currentData;

    const summaryQuery = useGetAtlasClusterSummaryQuery(
        clusterId,
        queryOptions,
    );

    const accountQuery = useGetAtlasAccountQuery(
        cluster?.accountId || skipToken,
        queryOptions,
    );

    const organizationQuery = useGetAtlasOrganizationQuery(
        cluster?.organizationId || skipToken,
        queryOptions,
    );

    const projectQuery = useGetAtlasProjectQuery(
        cluster?.projectId || skipToken,
        queryOptions,
    );

    const account = accountQuery.currentData;
    const organization = organizationQuery.currentData;
    const project = projectQuery.currentData;
    const summary = summaryQuery.currentData;

    // ========================================================
    // MUTATIONS
    // ========================================================

    const [syncCluster] =
        useSyncAtlasClusterMutation();

    const [deleteCluster] =
        useDeleteAtlasClusterMutation();

    // ========================================================
    // OPERATION AVAILABILITY
    // ========================================================

    const ancestorSyncing =
        account?.syncStatus === "SYNCING"
        || organization?.syncStatus === "SYNCING"
        || project?.syncStatus === "SYNCING";

    const syncDisabled =
        !account
        || !account.enabled
        || !organization
        || !project
        || accountQuery.isError
        || organizationQuery.isError
        || projectQuery.isError
        || ancestorSyncing;

    const deleteDisabled =
        operation !== null
        || ancestorSyncing
        || cluster?.syncStatus === "SYNCING";

    // ========================================================
    // OPERATION GUARD
    // ========================================================

    const beginOperation = (
        next: ClusterOperation,
    ): boolean => {

        if (operationRef.current) {
            return false;
        }

        operationRef.current = next;
        setOperation(next);

        return true;
    };

    const endOperation = () => {

        operationRef.current = null;
        setOperation(null);

    };

    // ========================================================
    // REFRESH
    // ========================================================

    const handleRefresh = async () => {

        const requests: Promise<unknown>[] = [
            clusterQuery.refetch().unwrap(),
            summaryQuery.refetch().unwrap(),
        ];

        if (!accountQuery.isUninitialized) {

            requests.push(
                accountQuery.refetch().unwrap(),
            );

        }

        if (!organizationQuery.isUninitialized) {

            requests.push(
                organizationQuery.refetch().unwrap(),
            );

        }

        if (!projectQuery.isUninitialized) {

            requests.push(
                projectQuery.refetch().unwrap(),
            );

        }

        const results = await Promise.allSettled(
            requests,
        );

        const failed = results.filter(
            result => result.status === "rejected",
        ).length;

        if (failed === 0) {

            toast.success("Cluster refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh cluster.");

        } else {

            toast.warning(
                "Some cluster information could not be refreshed.",
            );

        }
    };

    // ========================================================
    // SYNCHRONIZE CLUSTER
    // ========================================================

    const handleSync = async () => {

        if (
            !cluster
            || syncDisabled
            || cluster.syncStatus === "SYNCING"
            || !beginOperation("SYNC")
        ) {
            return;
        }

        const toastId = toast.loading(
            "Synchronizing cluster...",
        );

        try {

            const result = await syncCluster(
                clusterId,
            ).unwrap();

            const created = result.created ?? 0;
            const updated = result.updated ?? 0;
            const unavailable = result.unavailable ?? 0;
            const failed = result.failed ?? 0;

            const options = {
                id: toastId,
                description:
                    `Created: ${created}`
                    + ` · Updated: ${updated}`
                    + ` · Unavailable: ${unavailable}`
                    + ` · Failed: ${failed}`,
            };

            if (
                failed > 0
                && created + updated + unavailable === 0
            ) {

                toast.error(
                    "Cluster synchronization failed.",
                    options,
                );

            } else if (failed > 0 || unavailable > 0) {

                toast.warning(
                    "Synchronization completed with warnings.",
                    options,
                );

            } else {

                toast.info(
                    "Cluster synchronization returned.",
                    options,
                );

            }

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize cluster.",
                ),
                { id: toastId },
            );

        } finally {

            endOperation();

        }
    };

    // ========================================================
    // DELETE CLUSTER LOCALLY
    // ========================================================

    const handleDelete = async () => {

        if (
            !cluster
            || deleteDisabled
            || !beginOperation("DELETE")
        ) {
            return;
        }

        setDeleteError(null);

        try {

            const result = await deleteCluster(
                clusterId,
            ).unwrap();

            if (!result.success) {

                setDeleteError(
                    result.message
                    || "Unable to remove cluster.",
                );

                return;
            }

            toast.success(
                "Cluster removed locally.",
                {
                    description:
                        `Connections removed: ${result.deletedConnections}`,
                },
            );

            navigate(
                ATLAS_ROUTES.CLUSTERS,
                { replace: true },
            );

        } catch (error: unknown) {

            setDeleteError(
                getAtlasErrorMessage(
                    error,
                    "Unable to remove cluster.",
                ),
            );

        } finally {

            endOperation();

        }
    };

    return {

        cluster,
        account,
        organization,
        project,
        summary,

        clusterQuery,
        accountQuery,
        organizationQuery,
        projectQuery,
        summaryQuery,

        operation,

        isBusy: operation !== null,

        isSyncing: operation === "SYNC",

        isDeleting: operation === "DELETE",

        isRefreshing:
            clusterQuery.isFetching
            || summaryQuery.isFetching
            || accountQuery.isFetching
            || organizationQuery.isFetching
            || projectQuery.isFetching,

        syncDisabled,
        deleteDisabled,

        deleteError,

        clearDeleteError: () => setDeleteError(null),

        handleRefresh,
        handleSync,
        handleDelete,

    };
}
