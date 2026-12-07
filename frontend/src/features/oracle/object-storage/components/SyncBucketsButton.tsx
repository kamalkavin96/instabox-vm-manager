import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {

    useSyncAllOracleBucketsMutation,

    useSyncOracleTenancyBucketsMutation,

} from "../api/oracleObjectStorageApi";

import {

    getErrorMessage,

} from "../../tenancies/utils/tenancy.utils";

interface Props {

    tenancyId?: string;

    label?: string;

    className?: string;
}

export default function SyncBucketsButton({

    tenancyId,

    label,

    className,

}: Props) {

    const selectedTenancy =

        tenancyId && tenancyId !== "all"

            ? tenancyId

            : undefined;

    const [syncAll, globalState] =
        useSyncAllOracleBucketsMutation({

            fixedCacheKey: "oracle-buckets-global-sync",

        });

    const [syncTenancy, tenancyState] =
        useSyncOracleTenancyBucketsMutation({

            fixedCacheKey: `oracle-buckets-${selectedTenancy}`,

        });

    const loading =

        globalState.isLoading ||

        tenancyState.isLoading;

    async function handleSync() {

        try {

            const result = selectedTenancy

                ? await syncTenancy(selectedTenancy).unwrap()

                : await syncAll().unwrap();

            const message =

                `${result.synchronizedBuckets} buckets synchronized`;

            switch (result.status) {

                case "SUCCESS":

                    toast.success(message);

                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(

                        `${message}, ${result.failedScopes} failures`,

                    );

                    break;

                case "EMPTY":

                    toast.info("No tenancies registered");

                    break;

                case "FAILED":

                    toast.error(

                        result.failures[0]?.message ??

                        "Synchronization failed",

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

            disabled={loading}

            onClick={() => void handleSync()}

        >

            <RefreshCw className={`size-4 ${

                loading ? "animate-spin" : ""

            }`} />

            {loading

                ? "Syncing..."

                : label ?? (

                    selectedTenancy

                        ? "Sync Tenancy"

                        : "Sync All Tenancies"

                )}

        </Button>
    );
}