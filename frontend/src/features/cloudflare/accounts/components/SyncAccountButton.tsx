import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncCloudflareAccountMutation,
} from "../api/cloudflareAccountApi";

import { getErrorMessage } from "../utils/account.utils";

interface SyncAccountButtonProps {
    accountId: string;
    iconOnly?: boolean;
    disabled?: boolean;
}

export function SyncAccountButton({
    accountId,
    iconOnly = false,
    disabled = false,
}: SyncAccountButtonProps) {

    const [
        syncAccount,
        { isLoading },
    ] = useSyncCloudflareAccountMutation({
        fixedCacheKey: `cloudflare-account-sync-${accountId}`,
    });

    const handleSync = async () => {
        try {
            await syncAccount(accountId).unwrap();

            toast.success("Account synchronized");

        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    "Account synchronization failed"
                )
            );
        }
    };

    return (
        <Button
            variant="outline"
            size={iconOnly ? "icon" : "sm"}
            disabled={disabled || isLoading}
            onClick={handleSync}
            title="Synchronize account"
            aria-label="Synchronize account"
        >
            <RefreshCw
                className={`size-4 ${
                    isLoading ? "animate-spin" : ""
                }`}
            />

            {!iconOnly && (
                isLoading ? "Syncing..." : "Sync"
            )}

        </Button>
    );
}