import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import {
    useSyncCloudflareMeshNodesMutation,
} from "../api/cloudflareMeshApi";

import {
    getErrorMessage,
} from "../../accounts/utils/account.utils";

export function SyncMeshNodesButton({

    accountId,
    className,

}: {

    accountId: string;
    className: string;

}) {

    const [syncNodes, { isLoading }] =
        useSyncCloudflareMeshNodesMutation({

            fixedCacheKey: `sync-mesh-${accountId}`,

        });

    const handleSync = async () => {

        try {

            const nodes = await syncNodes({

                accountId,

                removeMissing: false,

            }).unwrap();

            toast.success(
                `${nodes.length} local Mesh nodes available after sync`
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Mesh synchronization failed"
                )
            );
        }
    };

    return (

        <Button
            variant="outline"
            disabled={isLoading || !accountId}
            onClick={handleSync}
            className={className}
            size="sm"
        >

            <RefreshCw
                className={cn(
                    "size-4",
                    isLoading && "animate-spin"
                )}
            />

            {isLoading ? "Synchronizing..." : "Sync Mesh Nodes"}

        </Button>

    );
}