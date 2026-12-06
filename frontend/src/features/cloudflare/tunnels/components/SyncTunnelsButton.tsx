import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    useSyncCloudflareTunnelsMutation,
} from "../api/cloudflareTunnelApi";

import {
    getErrorMessage,
} from "../utils/tunnel.utils";

interface SyncTunnelsButtonProps {
    accountId: string;
    className?: string;
    disabled?: boolean;
}

export function SyncTunnelsButton({
    accountId,
    className,
    disabled,
}: SyncTunnelsButtonProps) {

    const [
        syncTunnels,
        { isLoading },
    ] = useSyncCloudflareTunnelsMutation({

        fixedCacheKey: `sync-tunnels-${accountId}`,

    });

    const handleSync = async () => {

        try {

            const tunnels = await syncTunnels({

                accountId,
                removeMissing: false,

            }).unwrap();

            toast.success(
                `Tunnel synchronization completed. `
                + `${tunnels.length} local tunnels available.`
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Tunnel synchronization failed"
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
                : "Sync Tunnels"
            }

        </Button>
    );
}