import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllOracleStorageMutation,
    useSyncOracleStorageTenancyMutation,
} from "../api/oracleStorageApi";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

interface Props {
    tenancyId?: string;
    className?: string;
    label?: string;
}

export default function SyncStorageButton({
    tenancyId,
    className,
    label,
}: Props) {

    const selectedTenancy =
        tenancyId && tenancyId !== "all"
            ? tenancyId
            : undefined;

    const [syncAll, globalState] =
        useSyncAllOracleStorageMutation({
            fixedCacheKey: "oracle-storage-global-sync",
        });

    const [syncTenancy, tenancyState] =
        useSyncOracleStorageTenancyMutation({
            fixedCacheKey: `oracle-storage-sync-${selectedTenancy}`,
        });

    const isLoading =
        globalState.isLoading ||
        tenancyState.isLoading;

    async function handleSync() {

        try {

            const result = selectedTenancy

                ? await syncTenancy(selectedTenancy).unwrap()

                : await syncAll().unwrap();

            switch (result.status) {

                case "SUCCESS":

                    toast.success(
                        `${result.synchronizedResources} storage resources synchronized`,
                    );

                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(
                        `${result.synchronizedResources} synchronized, ${result.failedScopes} failures`,
                    );

                    break;

                case "EMPTY":

                    toast.info("No Oracle tenancies registered");

                    break;

                case "FAILED":

                    toast.error(
                        result.failures[0]?.message ??
                        "Storage synchronization failed",
                    );

                    break;
            }

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed"),
            );
        }
    }

    return (

        <Button

            variant="outline"

            className={className}

            disabled={isLoading}

            onClick={() => void handleSync()}

        >

            <RefreshCw
                className={`size-4 ${
                    isLoading ? "animate-spin" : ""
                }`}
            />

            {isLoading

                ? "Syncing..."

                : label ?? (
                    selectedTenancy
                        ? "Sync Tenancy"
                        : "Sync All Tenancies"
                )
            }

        </Button>
    );
}