import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    useSyncCloudflareDomainsMutation,
} from "../api/cloudflareDomainApi";

import {
    getErrorMessage,
} from "../utils/domain.utils";

export function SyncDomainsButton({

    accountId,
    className,

}: {

    accountId: string;
    className: string;

}) {

    const [syncDomains, { isLoading }] =
        useSyncCloudflareDomainsMutation({

            fixedCacheKey: `sync-domains-${accountId}`,

        });

    const handleSync = async () => {

        try {

            const domains =
                await syncDomains(accountId).unwrap();

            toast.success(
                `${domains.length} local domains available after sync`
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Domain synchronization failed"
                )
            );
        }
    };

    return (

        <Button
            variant="outline"
            disabled={!accountId || isLoading}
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

            {isLoading ? "Synchronizing..." : "Sync Domains"}

        </Button>

    );
}