import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    useSyncCloudflareZonesMutation,
} from "../api/cloudflareZoneApi";

import {
    getErrorMessage,
} from "../utils/zone.utils";

interface SyncZonesButtonProps {

    accountId: string;

    className?: string;

    disabled?: boolean;
}

export function SyncZonesButton({
    accountId,
    className,
    disabled,
}: SyncZonesButtonProps) {

    const [
        syncZones,
        { isLoading },
    ] = useSyncCloudflareZonesMutation({

        fixedCacheKey: `sync-zones-${accountId}`,

    });

    const handleSync = async () => {

        try {

            const zones = await syncZones({

                accountId,

                removeMissing: false,

            }).unwrap();

            toast.success(
                `Synchronization completed. `
                + `${zones.length} local zones available.`
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to synchronize zones"
                )
            );
        }
    };

    return (
        <Button
            variant="outline"
            size="sm"
            className={className}
            disabled={
                !accountId ||
                isLoading ||
                disabled
            }
            onClick={handleSync}
        >

            <RefreshCw
                className={cn(
                    "size-4",
                    isLoading && "animate-spin"
                )}
            />

            {isLoading
                ? "Synchronizing..."
                : "Sync Zones"
            }

        </Button>
    );
}