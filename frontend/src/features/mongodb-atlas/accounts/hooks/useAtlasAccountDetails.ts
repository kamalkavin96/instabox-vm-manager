import { useRef, useState } from "react";

import { useNavigate } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { toast } from "sonner";

import {
    useGetAtlasAccountQuery,
    useGetAtlasAccountSummaryQuery,
    useUpdateAtlasAccountMutation,
    useUpdateAtlasAccountCredentialsMutation,
    useValidateAtlasAccountMutation,
    useSyncAtlasAccountMutation,
    useDeleteAtlasAccountMutation,
} from "../api/atlasAccountApi";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import type {
    AtlasUpdateAccountRequest,
    AtlasUpdateCredentialsRequest,
    AtlasAccountValidationResponse,
} from "../types/atlasAccount.types";

type AccountOperation =
    | "UPDATE"
    | "CREDENTIALS"
    | "VALIDATE"
    | "SYNC"
    | "TOGGLE"
    | "DELETE";

export function useAtlasAccountDetails(accountId?: string) {

    const navigate = useNavigate();

    const operationRef = useRef<AccountOperation | null>(null);

    const [operation, setOperation] =
        useState<AccountOperation | null>(null);

    const [editError, setEditError] =
        useState<string | null>(null);

    const [credentialsError, setCredentialsError] =
        useState<string | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);

    const [validationResult, setValidationResult] =
        useState<AtlasAccountValidationResponse | null>(null);

    const accountQuery = useGetAtlasAccountQuery(
        accountId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const summaryQuery = useGetAtlasAccountSummaryQuery(
        accountId || skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const account = accountQuery.currentData;
    const summary = summaryQuery.currentData;

    const [updateAccount] = useUpdateAtlasAccountMutation();

    const [updateCredentials, credentialsMutation] =
        useUpdateAtlasAccountCredentialsMutation();

    const [validateAccount] = useValidateAtlasAccountMutation();

    const [syncAccount] = useSyncAtlasAccountMutation();

    const [deleteAccount] = useDeleteAtlasAccountMutation();

    const beginOperation = (next: AccountOperation) => {

        if (!accountId || operationRef.current) {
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

        if (!accountId) {
            return;
        }

        const results = await Promise.allSettled([
            accountQuery.refetch().unwrap(),
            summaryQuery.refetch().unwrap(),
        ]);

        const failed = results.filter(
            result => result.status === "rejected",
        ).length;

        if (failed === 0) {
            toast.success("Atlas account refreshed.");
        } else if (failed === results.length) {
            toast.error("Unable to refresh Atlas account.");
        } else {
            toast.warning("Some account data could not be refreshed.");
        }
    };

    // ========================================================
    // UPDATE ACCOUNT
    // ========================================================

    const handleUpdateAccount = async (
        request: AtlasUpdateAccountRequest,
    ): Promise<boolean> => {

        if (!accountId || !beginOperation("UPDATE")) {
            return false;
        }

        setEditError(null);

        try {

            await updateAccount({
                accountId,
                request,
            }).unwrap();

            toast.success("Account information updated.");

            return true;

        } catch (error: unknown) {

            setEditError(
                getAtlasErrorMessage(
                    error,
                    "Unable to update account.",
                ),
            );

            return false;

        } finally {
            endOperation();
        }
    };

    // ========================================================
    // UPDATE CREDENTIALS
    // ========================================================

    const handleUpdateCredentials = async (
        request: AtlasUpdateCredentialsRequest,
    ): Promise<boolean> => {

        if (!accountId || !beginOperation("CREDENTIALS")) {
            return false;
        }

        setCredentialsError(null);
        setValidationResult(null);

        try {

            await updateCredentials({
                accountId,
                request,
            }).unwrap();

            toast.success("Authentication credentials updated.");

            return true;

        } catch {

            setCredentialsError(
                "Unable to update credentials. Verify the credential pair and permissions.",
            );

            return false;

        } finally {

            credentialsMutation.reset();
            endOperation();

        }
    };

    // ========================================================
    // VALIDATE CREDENTIALS
    // ========================================================

    const handleValidate = async () => {

        if (
            !accountId
            || !account?.enabled
            || !beginOperation("VALIDATE")
        ) {
            return;
        }

        setValidationResult(null);

        const toastId = toast.loading(
            "Validating Atlas credentials...",
        );

        try {

            const result = await validateAccount(
                accountId,
            ).unwrap();

            setValidationResult(result);

            if (result.valid) {

                toast.success(
                    "Atlas credentials are valid.",
                    { id: toastId },
                );

            } else {

                toast.error(
                    "Atlas credential validation failed.",
                    { id: toastId },
                );

            }

        } catch {

            toast.error(
                "Unable to validate Atlas credentials.",
                { id: toastId },
            );

        } finally {
            endOperation();
        }
    };

    // ========================================================
    // SYNCHRONIZE ACCOUNT
    // ========================================================

    const handleSync = async () => {

        if (
            !accountId
            || !account?.enabled
            || account.syncStatus === "SYNCING"
            || !beginOperation("SYNC")
        ) {
            return;
        }

        const toastId = toast.loading(
            "Synchronizing Atlas account...",
        );

        try {

            const result = await syncAccount(accountId).unwrap();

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

            const failed = resources.reduce(
                (total, item) => total + (item?.failed ?? 0),
                0,
            );

            const unavailable = resources.reduce(
                (total, item) => total + (item?.unavailable ?? 0),
                0,
            );

            const options = {
                id: toastId,
                description:
                    `Created: ${created} · Updated: ${updated}`
                    + ` · Unavailable: ${unavailable} · Failed: ${failed}`,
            };

            if (result.syncStatus === "FAILED") {

                toast.error(
                    "Account synchronization failed.",
                    options,
                );

            } else if (
                result.syncStatus === "PARTIAL_SUCCESS"
                || failed > 0
                || unavailable > 0
            ) {

                toast.warning(
                    "Synchronization completed with warnings.",
                    options,
                );

            } else if (result.syncStatus === "SUCCESS") {

                toast.success(
                    "Atlas account synchronized.",
                    options,
                );

            } else {

                toast.info(
                    "Synchronization status updated.",
                    options,
                );

            }

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize account.",
                ),
                { id: toastId },
            );

        } finally {
            endOperation();
        }
    };

    // ========================================================
    // ENABLE / DISABLE
    // ========================================================

    const handleToggleEnabled = async (): Promise<boolean> => {

        if (
            !accountId
            || !account
            || !beginOperation("TOGGLE")
        ) {
            return false;
        }

        const enabled = !account.enabled;

        try {

            await updateAccount({
                accountId,
                request: { enabled },
            }).unwrap();

            setValidationResult(null);

            toast.success(
                enabled
                    ? "Atlas account enabled."
                    : "Atlas account disabled.",
            );

            return true;

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to change account status.",
                ),
            );

            return false;

        } finally {
            endOperation();
        }
    };

    // ========================================================
    // REMOVE LOCALLY
    // ========================================================

    const handleDelete = async () => {

        if (
            !accountId
            || !account
            || account.syncStatus === "SYNCING"
            || !beginOperation("DELETE")
        ) {
            return;
        }

        setDeleteError(null);

        try {

            const result = await deleteAccount(accountId).unwrap();

            if (!result.success) {

                setDeleteError(
                    result.message || "Unable to remove account.",
                );

                return;
            }

            toast.success(
                "Atlas account removed locally.",
                {
                    description:
                        `Organizations: ${result.deletedOrganizations}`
                        + ` · Projects: ${result.deletedProjects}`
                        + ` · Clusters: ${result.deletedClusters}`
                        + ` · Connections: ${result.deletedConnections}`,
                },
            );

            navigate(
                ATLAS_ROUTES.ACCOUNTS,
                { replace: true },
            );

        } catch (error: unknown) {

            setDeleteError(
                getAtlasErrorMessage(
                    error,
                    "Unable to remove account.",
                ),
            );

        } finally {
            endOperation();
        }
    };

    return {

        account,
        summary,

        accountQuery,
        summaryQuery,

        operation,
        isBusy: operation !== null,
        isRefreshing:
            accountQuery.isFetching || summaryQuery.isFetching,

        isUpdating: operation === "UPDATE",
        isUpdatingCredentials: operation === "CREDENTIALS",
        isValidating: operation === "VALIDATE",
        isSyncing: operation === "SYNC",
        isToggling: operation === "TOGGLE",
        isDeleting: operation === "DELETE",

        editError,
        credentialsError,
        deleteError,
        validationResult,

        clearEditError: () => setEditError(null),
        clearCredentialsError: () => setCredentialsError(null),
        clearDeleteError: () => setDeleteError(null),

        handleRefresh,
        handleUpdateAccount,
        handleUpdateCredentials,
        handleValidate,
        handleSync,
        handleToggleEnabled,
        handleDelete,

    };
}
