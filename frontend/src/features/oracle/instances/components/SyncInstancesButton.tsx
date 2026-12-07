import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllOracleInstancesMutation,
    useSyncOracleTenancyInstancesMutation,
    useSyncOracleInstancesMutation,
} from "../api/oracleInstanceApi";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";


interface SyncInstancesButtonProps {

    tenancyId?: string;

    compartmentId?: string;

    region?: string;

    className?: string;

    disabled?: boolean;

    label?: string;

    showResult?: boolean;
}


function normalizeSelection(value?: string): string | undefined {

    const normalized = value?.trim();

    if (
        !normalized ||
        normalized.toLowerCase() === "all"
    ) {
        return undefined;
    }

    return normalized;
}


export default function SyncInstancesButton({

    tenancyId,

    compartmentId,

    region,

    className,

    disabled = false,

    label,

}: SyncInstancesButtonProps) {

    const selectedTenancy =
        normalizeSelection(tenancyId);

    const selectedCompartment =
        normalizeSelection(compartmentId);

    const selectedRegion =
        normalizeSelection(region);


    // ==============================================
    // Synchronization Mode
    // ==============================================

    const globalMode =
        !selectedTenancy;

    const scopedMode =
        Boolean(
            selectedTenancy &&
            selectedCompartment &&
            selectedRegion,
        );

    const tenancyMode =
        Boolean(
            selectedTenancy &&
            !selectedCompartment &&
            !selectedRegion,
        );

    const validSelection =
        (
            globalMode &&
            !selectedCompartment &&
            !selectedRegion
        ) ||
        tenancyMode ||
        scopedMode;


    // ==============================================
    // Global Synchronization
    // ==============================================

    const [
        syncAll,
        {
            isLoading: globalSyncing,
        },
    ] = useSyncAllOracleInstancesMutation({

        fixedCacheKey:
            "sync-all-oracle-instances",

    });


    // ==============================================
    // Tenancy Synchronization
    // ==============================================

    const [
        syncTenancy,
        {
            isLoading: tenancySyncing,
        },
    ] = useSyncOracleTenancyInstancesMutation({

        fixedCacheKey:
            `sync-oracle-tenancy-instances-${selectedTenancy}`,

    });


    // ==============================================
    // Compartment Synchronization
    // ==============================================

    const [
        syncScope,
        {
            isLoading: scopeSyncing,
        },
    ] = useSyncOracleInstancesMutation({

        fixedCacheKey:
            `sync-instances-${selectedTenancy}-${selectedCompartment}-${selectedRegion}`,

    });


    const isLoading =
        globalSyncing ||
        tenancySyncing ||
        scopeSyncing;

    const isDisabled =
        disabled ||
        isLoading ||
        !validSelection;


    // ==============================================
    // Synchronization Handler
    // ==============================================

    async function handleSync() {

        if (isDisabled) return;

        try {

            // --------------------------------------
            // Mode 1: All Tenancies
            // --------------------------------------

            if (globalMode) {

                const result =
                    await syncAll().unwrap();

                switch (result.status) {

                    case "SUCCESS":

                        toast.success(
                            `${result.synchronizedInstances} instances synchronized across ${result.totalTenancies} tenancies`,
                        );

                        break;

                    case "PARTIAL_SUCCESS":

                        toast.warning(
                            `${result.synchronizedInstances} instances synchronized. ${result.failedTenancies} tenancies failed and ${result.partialTenancies} partially completed.`,
                        );

                        break;

                    case "EMPTY":

                        toast.info(
                            "No Oracle tenancies registered",
                        );

                        break;

                    case "FAILED":

                        toast.error(
                            "All tenancy synchronizations failed",
                        );

                        break;
                }

                return;
            }


            // --------------------------------------
            // Mode 2: Single Tenancy
            // --------------------------------------

            if (tenancyMode && selectedTenancy) {

                const result =
                    await syncTenancy(
                        selectedTenancy,
                    ).unwrap();

                switch (result.status) {

                    case "SUCCESS":

                        toast.success(
                            `${result.synchronizedInstances} instances synchronized`,
                        );

                        break;

                    case "PARTIAL_SUCCESS":

                        toast.warning(
                            `${result.synchronizedInstances} instances synchronized. ${result.failedScopes} scopes failed.`,
                        );

                        break;

                    case "FAILED":

                        toast.error(
                            "Tenancy synchronization failed",
                        );

                        break;
                }

                return;
            }


            // --------------------------------------
            // Mode 3: Compartment and Region
            // --------------------------------------

            if (
                selectedTenancy &&
                selectedCompartment &&
                selectedRegion
            ) {

                const result =
                    await syncScope({

                        tenancyId: selectedTenancy,

                        compartmentId: selectedCompartment,

                        region: selectedRegion,

                    }).unwrap();

                toast.success(
                    `${result.length} local instances available after synchronization`,
                );
            }

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Instance synchronization failed",
                ),
            );
        }
    }


    // ==============================================
    // Button Label
    // ==============================================

    const buttonLabel =

        label ??

        (
            globalMode

                ? "Sync All Tenancies"

                : scopedMode

                    ? "Sync Instances"

                    : "Sync Tenancy"
        );


    const tooltip = !validSelection

        ? "Select both compartment and region, or clear both filters"

        : globalMode

            ? "Synchronize every registered Oracle tenancy"

            : scopedMode

                ? "Synchronize selected compartment and region"

                : "Synchronize all instances in the selected tenancy";


    // ==============================================
    // Render
    // ==============================================

    return (

        <span title={tooltip}>

            <Button

                variant="outline"

                size="sm"

                className={className}

                disabled={isDisabled}

                onClick={() => void handleSync()}

            >

                <RefreshCw

                    className={`size-4 ${
                        isLoading
                            ? "animate-spin"
                            : ""
                    }`}

                />

                {isLoading
                    ? "Syncing..."
                    : buttonLabel
                }

            </Button>

        </span>
    );
}