import { useRef, useState } from "react";

import { useNavigate } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { toast } from "sonner";

import {
    useGetAtlasOrganizationQuery,
    useGetAtlasOrganizationSummaryQuery,
    useSyncAtlasOrganizationMutation,
    useDeleteAtlasOrganizationMutation,
} from "../api/atlasOrganizationApi";

import {
    useGetAtlasAccountQuery,
} from "../../accounts/api/atlasAccountApi";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

type OrganizationOperation = "SYNC" | "DELETE";

export function useAtlasOrganizationDetails(
    organizationId?: string,
) {

    const navigate = useNavigate();

    const operationRef =
        useRef<OrganizationOperation | null>(null);

    const [operation, setOperation] =
        useState<OrganizationOperation | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);

    // ========================================================
    // QUERIES
    // ========================================================

    const organizationQuery = useGetAtlasOrganizationQuery(
        organizationId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const organization = organizationQuery.currentData;

    const summaryQuery = useGetAtlasOrganizationSummaryQuery(
        organizationId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const accountQuery = useGetAtlasAccountQuery(
        organization?.accountId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const account = accountQuery.currentData;
    const summary = summaryQuery.currentData;

    // ========================================================
    // MUTATIONS
    // ========================================================

    const [syncOrganization] =
        useSyncAtlasOrganizationMutation();

    const [deleteOrganization] =
        useDeleteAtlasOrganizationMutation();

    const syncDisabled =
        !account
        || !account.enabled
        || account.syncStatus === "SYNCING"
        || accountQuery.isError;

    // ========================================================
    // OPERATION GUARD
    // ========================================================

    const beginOperation = (
        next: OrganizationOperation,
    ): boolean => {

        if (!organizationId || operationRef.current) {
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

        if (!organizationId) {
            return;
        }

        const requests = [
            organizationQuery.refetch().unwrap(),
            summaryQuery.refetch().unwrap(),
        ];

        const results = await Promise.allSettled([
            ...requests,
            ...(organization?.accountId
                ? [accountQuery.refetch().unwrap()]
                : []),
        ]);

        const failed = results.filter(
            result => result.status === "rejected",
        ).length;

        if (failed === 0) {

            toast.success("Organization refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh organization.");

        } else {

            toast.warning(
                "Some organization data could not be refreshed.",
            );

        }
    };

    // ========================================================
    // SYNCHRONIZE ORGANIZATION
    // ========================================================

    const handleSync = async () => {

        if (
            !organizationId
            || !organization
            || syncDisabled
            || organization.syncStatus === "SYNCING"
            || !beginOperation("SYNC")
        ) {
            return;
        }

        const toastId = toast.loading(
            "Synchronizing organization...",
        );

        try {

            const result = await syncOrganization(
                organizationId,
            ).unwrap();

            const resources = [
                result.organizations,
                result.projects,
                result.clusters,
            ];

            const created = resources.reduce(
                (total, item) => total + (item?.created ?? 0),
                0,
            );

            const updated = resources.reduce(
                (total, item) => total + (item?.updated ?? 0),
                0,
            );

            const unavailable = resources.reduce(
                (total, item) => total + (item?.unavailable ?? 0),
                0,
            );

            const failed = resources.reduce(
                (total, item) => total + (item?.failed ?? 0),
                0,
            );

            const options = {
                id: toastId,
                description:
                    `Created: ${created} · Updated: ${updated}`
                    + ` · Unavailable: ${unavailable}`
                    + ` · Failed: ${failed}`,
            };

            // The resource sync response contains counters.
            // Do not assume HTTP 200 means full synchronization.

            if (
                failed > 0
                && created + updated + unavailable === 0
            ) {

                toast.error(
                    "Organization synchronization failed.",
                    options,
                );

            } else if (failed > 0 || unavailable > 0) {

                toast.warning(
                    "Synchronization completed with warnings.",
                    options,
                );

            } else {

                toast.info(
                    "Organization synchronization returned.",
                    options,
                );

            }

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize organization.",
                ),
                { id: toastId },
            );

        } finally {

            endOperation();

        }
    };

    // ========================================================
    // DELETE ORGANIZATION LOCALLY
    // ========================================================

    const handleDelete = async () => {

        if (
            !organizationId
            || !organization
            || organization.syncStatus === "SYNCING"
            || account?.syncStatus === "SYNCING"
            || !beginOperation("DELETE")
        ) {
            return;
        }

        setDeleteError(null);

        try {

            const result = await deleteOrganization(
                organizationId,
            ).unwrap();

            if (!result.success) {

                setDeleteError(
                    result.message || "Unable to remove organization.",
                );

                return;
            }

            toast.success(
                "Organization removed locally.",
                {
                    description:
                        `Projects: ${result.deletedProjects}`
                        + ` · Clusters: ${result.deletedClusters}`
                        + ` · Connections: ${result.deletedConnections}`,
                },
            );

            navigate(
                ATLAS_ROUTES.ORGANIZATIONS,
                { replace: true },
            );

        } catch (error: unknown) {

            setDeleteError(
                getAtlasErrorMessage(
                    error,
                    "Unable to remove organization.",
                ),
            );

        } finally {

            endOperation();

        }
    };

    return {

        organization,
        account,
        summary,

        organizationQuery,
        accountQuery,
        summaryQuery,

        operation,

        isBusy: operation !== null,

        isSyncing: operation === "SYNC",

        isDeleting: operation === "DELETE",

        isRefreshing:
            organizationQuery.isFetching
            || summaryQuery.isFetching
            || accountQuery.isFetching,

        syncDisabled,

        deleteDisabled:
            operation !== null
            || organization?.syncStatus === "SYNCING"
            || account?.syncStatus === "SYNCING",

        deleteError,

        clearDeleteError: () => setDeleteError(null),

        handleRefresh,
        handleSync,
        handleDelete,

    };
}
