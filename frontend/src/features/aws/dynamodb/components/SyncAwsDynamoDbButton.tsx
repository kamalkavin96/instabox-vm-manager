import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllAwsDynamoDbMutation,
    useSyncAwsDynamoDbAccountMutation,
    useSyncAwsDynamoDbRegionMutation,
    useSyncAwsDynamoDbTableMutation,
} from "../api/awsDynamoDbApi";

import type {
    AwsDynamoDbSyncResponse,
} from "../types/awsDynamoDb.types";

import { getApiError } from "../utils/dynamoDbUtils";

interface Props {

    accountId?: number;

    region?: string;

    tableName?: string;

    label?: string;

    className?: string;

    disabled?: boolean;

    removeMissing?: boolean;
}

export default function SyncAwsDynamoDbButton({

    accountId,
    region,
    tableName,
    label,
    className,
    disabled,
    removeMissing = false,

}: Props) {

    const [syncAll, globalState] =
        useSyncAllAwsDynamoDbMutation({
            fixedCacheKey: "aws-dynamodb-global-sync",
        });

    const [syncAccount, accountState] =
        useSyncAwsDynamoDbAccountMutation();

    const [syncRegion, regionState] =
        useSyncAwsDynamoDbRegionMutation();

    const [syncTable, tableState] =
        useSyncAwsDynamoDbTableMutation();

    const busy =
        globalState.isLoading ||
        accountState.isLoading ||
        regionState.isLoading ||
        tableState.isLoading;

    const notify = (
        result: AwsDynamoDbSyncResponse
    ) => {

        const message =
            `${result.synchronizedTables} tables synchronized`;

        switch (result.status) {

            case "FAILED":

                toast.error(
                    `Synchronization failed: ${result.failures[0]?.message ?? "Unknown error"}`
                );

                break;

            case "PARTIAL_SUCCESS":

                toast.warning(
                    `${message}. ${result.failedRegions} scopes failed.`
                );

                break;

            case "EMPTY":

                toast.info("No eligible accounts or regions found");

                break;

            default:

                toast.success(message);
        }
    };

    const synchronize = async () => {

        try {

            if (tableName && accountId && region) {

                await syncTable({
                    accountId,
                    region,
                    tableName,
                }).unwrap();

                toast.success("Table synchronized");

                return;
            }

            if (accountId && region) {

                notify(
                    await syncRegion({
                        accountId,
                        region,
                        removeMissing,
                    }).unwrap()
                );

                return;
            }

            if (accountId) {

                notify(
                    await syncAccount({
                        accountId,
                        removeMissing,
                    }).unwrap()
                );

                return;
            }

            notify(
                await syncAll({
                    removeMissing,
                }).unwrap()
            );

        } catch (error) {

            toast.error(getApiError(error));
        }
    };

    const invalidScope =
        Boolean(region && !accountId) ||
        Boolean(tableName && (!accountId || !region));

    return (

        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || busy || invalidScope}
            onClick={synchronize}
            className={`gap-2 ${className ?? ""}`}
        >

            <RefreshCw
                className={`size-3.5 ${busy ? "animate-spin" : ""}`}
            />

            {busy
                ? "Syncing..."
                : label ?? (accountId ? "Sync" : "Sync All")}

        </Button>
    );
}