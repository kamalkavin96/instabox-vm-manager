import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    useSyncTailscaleDnsMutation,
    useSyncAllTailscaleDnsMutation,
} from "../api/tailscaleDnsApi";

interface Props {
    accountId?: number;
    label?: string;
    className?: string;
}

export default function SyncDnsButton({
    accountId,
    label,
    className,
}: Props) {

    const [syncAccount, accountState] =
        useSyncTailscaleDnsMutation();

    const [syncAll, globalState] =
        useSyncAllTailscaleDnsMutation({
            fixedCacheKey: "tailscale-global-dns-sync",
        });

    const loading =
        accountState.isLoading ||
        globalState.isLoading;

    const handleSync = async () => {

        try {

            if (accountId !== undefined) {

                await syncAccount(accountId).unwrap();

                toast.success("DNS configuration synchronized");

                return;
            }

            const result = await syncAll().unwrap();

            switch (result.status) {

                case "SUCCESS":

                    toast.success(
                        `${result.successfulAccounts} accounts synchronized`
                    );

                    break;

                case "PARTIAL_SUCCESS":

                    toast.warning(
                        `${result.successfulAccounts} synchronized, ` +
                        `${result.failedAccounts} failed`
                    );

                    break;

                case "EMPTY":

                    toast.info("No Tailscale accounts registered");

                    break;

                case "FAILED":

                    toast.error("DNS synchronization failed");

                    break;
            }

        } catch {

            toast.error("Unable to synchronize DNS");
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
                accountId === undefined
                    ? "Sync All"
                    : "Sync DNS"
            )}
        </Button>
    );
}