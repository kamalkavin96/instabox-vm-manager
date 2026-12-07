import { RefreshCw } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncAllTailscaleAccountsMutation,
    useSyncTailscaleAccountMutation,
} from "../api/tailscaleAccountApi";

interface Props {

    accountId?: number;

    label?: string;

    className?: string;
}

export default function SyncTailscaleAccountsButton({

    accountId,
    label,
    className,

}: Props) {

    const [syncAll, globalState] =
        useSyncAllTailscaleAccountsMutation({
            fixedCacheKey: "tailscale-global-account-sync",
        });

    const [syncAccount, accountState] =
        useSyncTailscaleAccountMutation();

    const loading =
        globalState.isLoading || accountState.isLoading;

    const handleSync = async () => {

        try {

            if (accountId !== undefined) {

                await syncAccount(accountId).unwrap();

                toast.success("Account synchronized");

            } else {

                const result = await syncAll().unwrap();

                if (result.status === "EMPTY") {

                    toast.info("No accounts registered");

                } else if (result.status === "SUCCESS") {

                    toast.success(
                        `${result.successfulAccounts} accounts synchronized`
                    );

                } else if (result.status === "FAILED") {

                    toast.error("Account synchronization failed");

                } else {

                    toast.warning(
                        `${result.successfulAccounts} successful, ` +
                        `${result.failedAccounts} failed`
                    );
                }
            }

        } catch {

            toast.error("Synchronization failed");
        }
    };

    return (

        <Button
            variant="outline"
            className={className}
            disabled={loading}
            onClick={handleSync}
        >

            <RefreshCw
                className={`size-4 ${loading ? "animate-spin" : ""}`}
            />

            {label ?? (
                accountId !== undefined
                    ? "Sync"
                    : "Sync All"
            )}

        </Button>
    );
}