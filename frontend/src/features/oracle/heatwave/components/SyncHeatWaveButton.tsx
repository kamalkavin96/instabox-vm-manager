import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllOracleHeatWaveMutation,
    useSyncOracleHeatWaveTenancyMutation,
    useSyncOracleHeatWaveScopeMutation,
} from "../api/oracleHeatWaveApi";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

interface Props {
    tenancyId?: string;
    compartmentId?: string;
    region?: string;
    className?: string;
    label?: string;
    disabled?: boolean;
}

const normalize = (value?: string) => {

    const normalized = value?.trim();

    return !normalized || normalized.toLowerCase() === "all"
        ? undefined
        : normalized;
};

export default function SyncHeatWaveButton({

    tenancyId,
    compartmentId,
    region,
    className,
    label,
    disabled = false,

}: Props) {

    const tenancy = normalize(tenancyId);

    const compartment = normalize(compartmentId);

    const selectedRegion = normalize(region);

    const [syncAll, globalState] =
        useSyncAllOracleHeatWaveMutation({

            fixedCacheKey: "sync-all-oracle-heatwave",
        });

    const [syncTenancy, tenancyState] =
        useSyncOracleHeatWaveTenancyMutation({

            fixedCacheKey: `sync-heatwave-${tenancy}`,
        });

    const [syncScope, scopeState] =
        useSyncOracleHeatWaveScopeMutation({

            fixedCacheKey:
                `sync-heatwave-${tenancy}-${compartment}-${selectedRegion}`,
        });

    const isLoading =
        globalState.isLoading ||
        tenancyState.isLoading ||
        scopeState.isLoading;

    const globalMode =
        !tenancy && !compartment && !selectedRegion;

    const tenancyMode =
        !!tenancy && !compartment && !selectedRegion;

    const scopedMode =
        !!tenancy && !!compartment && !!selectedRegion;

    const validSelection =
        globalMode || tenancyMode || scopedMode;

    async function handleSync() {

        if (disabled || isLoading || !validSelection) {
            return;
        }

        try {

            const result = globalMode

                ? await syncAll().unwrap()

                : tenancyMode && tenancy

                    ? await syncTenancy(tenancy).unwrap()

                    : await syncScope({

                        tenancyId: tenancy!,

                        compartmentId: compartment!,

                        region: selectedRegion!,

                    }).unwrap();

            switch (result.status) {

                case "SUCCESS":

                    toast.success(
                        `${result.synchronizedDbSystems} DB systems synchronized`,
                    );

                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(
                        `${result.synchronizedDbSystems} DB systems synchronized. ${result.failures.length} failures.`,
                    );

                    break;

                case "EMPTY":

                    toast.info("No Oracle tenancies registered");

                    break;

                case "FAILED":

                    toast.error(
                        result.failures[0]?.message ??
                        "HeatWave synchronization failed",
                    );

                    break;
            }

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "HeatWave synchronization failed",
                ),
            );
        }
    }

    return (

        <Button

            variant="outline"

            size="sm"

            className={className}

            disabled={
                disabled ||
                isLoading ||
                !validSelection
            }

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

                    globalMode

                        ? "Sync All Tenancies"

                        : scopedMode

                            ? "Sync DB Systems"

                            : "Sync Tenancy"
                )
            }

        </Button>
    );
}