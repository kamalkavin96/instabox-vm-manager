import { useRef, useState } from "react";

import { useNavigate } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { toast } from "sonner";

import {
    useGetAtlasProjectQuery,
    useGetAtlasProjectSummaryQuery,
    useSyncAtlasProjectMutation,
    useDeleteAtlasProjectMutation,
} from "../api/atlasProjectApi";

import {
    useGetAtlasAccountQuery,
} from "../../accounts/api/atlasAccountApi";

import {
    useGetAtlasOrganizationQuery,
} from "../../organizations/api/atlasOrganizationApi";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

type ProjectOperation = "SYNC" | "DELETE";

export function useAtlasProjectDetails(
    projectId: string,
) {

    const navigate = useNavigate();

    const operationRef =
        useRef<ProjectOperation | null>(null);

    const [operation, setOperation] =
        useState<ProjectOperation | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);

    // ========================================================
    // QUERIES
    // ========================================================

    const projectQuery = useGetAtlasProjectQuery(
        projectId,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const project = projectQuery.currentData;

    const summaryQuery = useGetAtlasProjectSummaryQuery(
        projectId,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const accountQuery = useGetAtlasAccountQuery(
        project?.accountId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const organizationQuery = useGetAtlasOrganizationQuery(
        project?.organizationId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const account = accountQuery.currentData;
    const organization = organizationQuery.currentData;
    const summary = summaryQuery.currentData;

    // ========================================================
    // MUTATIONS
    // ========================================================

    const [syncProject] = useSyncAtlasProjectMutation();

    const [deleteProject] = useDeleteAtlasProjectMutation();

    // ========================================================
    // OPERATION AVAILABILITY
    // ========================================================

    const ancestorSyncing =
        account?.syncStatus === "SYNCING"
        || organization?.syncStatus === "SYNCING";

    const syncDisabled =
        !account
        || !account.enabled
        || !organization
        || accountQuery.isError
        || organizationQuery.isError
        || ancestorSyncing;

    const deleteDisabled =
        operation !== null
        || ancestorSyncing
        || project?.syncStatus === "SYNCING";

    // ========================================================
    // OPERATION GUARD
    // ========================================================

    const beginOperation = (
        next: ProjectOperation,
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
            projectQuery.refetch().unwrap(),
            summaryQuery.refetch().unwrap(),
        ];

        if (project?.accountId) {

            requests.push(
                accountQuery.refetch().unwrap(),
            );

        }

        if (project?.organizationId) {

            requests.push(
                organizationQuery.refetch().unwrap(),
            );

        }

        const results = await Promise.allSettled(
            requests,
        );

        const failed = results.filter(
            result => result.status === "rejected",
        ).length;

        if (failed === 0) {

            toast.success("Project refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh project.");

        } else {

            toast.warning(
                "Some project information could not be refreshed.",
            );

        }
    };

    // ========================================================
    // SYNCHRONIZE PROJECT
    // ========================================================

    const handleSync = async () => {

        if (
            !project
            || syncDisabled
            || project.syncStatus === "SYNCING"
            || !beginOperation("SYNC")
        ) {
            return;
        }

        const toastId = toast.loading(
            "Synchronizing project...",
        );

        try {

            const result = await syncProject(
                projectId,
            ).unwrap();

            const resources = [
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
                    "Project synchronization failed.",
                    options,
                );

            } else if (failed > 0 || unavailable > 0) {

                toast.warning(
                    "Synchronization completed with warnings.",
                    options,
                );

            } else {

                toast.info(
                    "Project synchronization returned.",
                    options,
                );

            }

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize project.",
                ),
                { id: toastId },
            );

        } finally {

            endOperation();

        }
    };

    // ========================================================
    // DELETE PROJECT LOCALLY
    // ========================================================

    const handleDelete = async () => {

        if (
            !project
            || deleteDisabled
            || !beginOperation("DELETE")
        ) {
            return;
        }

        setDeleteError(null);

        try {

            const result = await deleteProject(
                projectId,
            ).unwrap();

            if (!result.success) {

                setDeleteError(
                    result.message
                    || "Unable to remove project.",
                );

                return;

            }

            toast.success(
                "Project removed locally.",
                {
                    description:
                        `Clusters: ${result.deletedClusters}`
                        + ` · Connections: ${result.deletedConnections}`,
                },
            );

            navigate(
                ATLAS_ROUTES.PROJECTS,
                { replace: true },
            );

        } catch (error: unknown) {

            setDeleteError(
                getAtlasErrorMessage(
                    error,
                    "Unable to remove project.",
                ),
            );

        } finally {

            endOperation();

        }
    };

    return {

        project,
        account,
        organization,
        summary,

        projectQuery,
        accountQuery,
        organizationQuery,
        summaryQuery,

        operation,

        isBusy: operation !== null,

        isSyncing: operation === "SYNC",

        isDeleting: operation === "DELETE",

        isRefreshing:
            projectQuery.isFetching
            || summaryQuery.isFetching
            || accountQuery.isFetching
            || organizationQuery.isFetching,

        syncDisabled,
        deleteDisabled,

        deleteError,

        clearDeleteError: () => setDeleteError(null),

        handleRefresh,
        handleSync,
        handleDelete,

    };
}
