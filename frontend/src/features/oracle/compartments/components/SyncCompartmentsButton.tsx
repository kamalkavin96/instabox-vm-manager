import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncOracleCompartmentsMutation,
} from "../api/oracleCompartmentApi";

import {
    getErrorMessage,
} from "../utils/compartment.utils";

interface Props {
    tenancyId: string;
    className?: string;
}

export default function SyncCompartmentsButton({
    tenancyId,
    className,
}: Props) {

    const [sync, { isLoading }] =
        useSyncOracleCompartmentsMutation({
            fixedCacheKey: `sync-oracle-compartments-${tenancyId}`,
        });

    async function handleSync() {

        try {

            const result = await sync(tenancyId).unwrap();

            toast.success(
                `${result.length} local compartments available after sync`,
            );

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed"),
            );
        }
    }

    return (
        <Button
            size="sm"
            variant="outline"
            className={className}
            disabled={!tenancyId || isLoading}
            onClick={() => void handleSync()}
        >
            <RefreshCw
                className={`size-4 ${
                    isLoading ? "animate-spin" : ""
                }`}
            />

            {isLoading ? "Syncing..." : "Sync"}
        </Button>
    );
}