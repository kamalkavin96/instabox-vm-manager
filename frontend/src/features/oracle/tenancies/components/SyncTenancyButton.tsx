import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncOracleTenancyMutation,
} from "../api/oracleTenancyApi";

import {
    getErrorMessage,
} from "../utils/tenancy.utils";

interface SyncTenancyButtonProps {
    tenancyId: string;
    className?: string;
}

export default function SyncTenancyButton({
    tenancyId,
    className,
}: SyncTenancyButtonProps) {

    const [syncTenancy, { isLoading }] =
        useSyncOracleTenancyMutation({
            fixedCacheKey: `sync-oracle-tenancy-${tenancyId}`,
        });

    async function handleSync() {

        try {

            await syncTenancy(tenancyId).unwrap();

            toast.success("Tenancy synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed"),
            );
        }
    }

    return (
        <Button
            variant="outline"
            size="sm"
            className={className}
            disabled={isLoading || !tenancyId}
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